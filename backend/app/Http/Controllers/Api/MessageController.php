<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Appointment;
use App\Models\Conversation;
use App\Models\Doctor;
use App\Models\MedibookAccount;
use App\Models\Patient;
use App\Models\TelehealthMessage;
use App\Services\ChatService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class MessageController extends Controller
{
    public function __construct(
        private ChatService $chat,
        private NotificationService $notifications,
    ) {}

    private function account(Request $request): MedibookAccount
    {
        return $request->attributes->get('account');
    }

    public function unreadCount(Request $request): JsonResponse
    {
        $account = $this->account($request);
        $count = TelehealthMessage::where('receiver_type', $account->role)
            ->where('receiver_id', $account->entity->id)
            ->where('read', false)
            ->count();

        return response()->json(['count' => $count]);
    }

    public function conversations(Request $request): JsonResponse
    {
        $account = $this->account($request);
        $type = $account->role;
        $id = $account->entity->id;

        $conversations = Conversation::whereHas('participants', fn ($q) => $q
            ->where('participant_type', $type)->where('participant_id', $id))
            ->with(['participants', 'lastMessage'])
            ->get()
            ->sortByDesc(fn ($conv) => $conv->lastMessage?->sent_at?->timestamp ?? 0)
            ->values();

        $data = $conversations->map(function ($conv) use ($type, $id) {
            $other = $conv->participants->first(
                fn ($p) => !($p->participant_type === $type && (int) $p->participant_id === (int) $id)
            );
            $otherInfo = $this->participantInfo($other?->participant_type, (int) $other?->participant_id);
            $last = $conv->lastMessage;
            $unread = TelehealthMessage::where('conversation_id', $conv->id)
                ->where('receiver_type', $type)
                ->where('receiver_id', $id)
                ->where('read', false)
                ->count();

            return [
                'id' => $conv->id,
                'name' => $otherInfo['name'],
                'role' => $otherInfo['role'],
                'initials' => $otherInfo['initials'] ?? '',
                'lastMessage' => $last?->text ?? '',
                'time' => $last?->sent_at?->timezone(config('app.timezone'))->format('g:i A') ?? '',
                'dateLabel' => $last?->sent_at?->timezone(config('app.timezone'))->format('D, j M') ?? '',
                'lastMessageAt' => $last?->sent_at?->timezone(config('app.timezone'))->toIso8601String() ?? '',
                'unread' => $unread,
            ];
        });

        return response()->json(['data' => $data]);
    }

    public function messages(Request $request, int $conversationId): JsonResponse
    {
        $account = $this->account($request);
        $conv = $this->authorizedConversation($account, $conversationId);

        $messages = TelehealthMessage::where('conversation_id', $conv->id)
            ->orderBy('sent_at', 'asc')
            ->orderBy('id', 'asc')
            ->get()
            ->map(fn ($m) => $this->formatMessageRow($m, $account))
            ->values();

        TelehealthMessage::withoutTimestamps(function () use ($conv, $account) {
            TelehealthMessage::where('conversation_id', $conv->id)
                ->where('receiver_type', $account->role)
                ->where('receiver_id', $account->entity->id)
                ->where('read', false)
                ->update(['read' => true]);
        });

        return response()->json(['data' => $messages]);
    }

    public function send(Request $request): JsonResponse
    {
        $account = $this->account($request);
        $data = $request->validate([
            'conversation_id' => 'nullable|exists:conversations,id',
            'receiver_type' => 'required_without:conversation_id|in:patient,doctor,admin',
            'receiver_id' => 'required_without:conversation_id|integer',
            'text' => 'nullable|string',
            'type' => 'in:text,invite',
            'metadata' => 'nullable|array',
        ]);

        if (isset($data['conversation_id'])) {
            $conv = $this->authorizedConversation($account, (int) $data['conversation_id']);
            $other = $conv->participants->first(
                fn ($p) => !($p->participant_type === $account->role && (int) $p->participant_id === (int) $account->entity->id)
            );
            $receiverType = $other->participant_type;
            $receiverId = (int) $other->participant_id;
        } else {
            $receiverType = $data['receiver_type'];
            $receiverId = (int) $data['receiver_id'];
            if (!$this->chat->canMessage($account->role, $account->entity->id, $receiverType, $receiverId)) {
                return response()->json([
                    'message' => 'You can only message your doctors (with appointments) or MediBook admin.',
                ], 403);
            }
            $conv = $this->chat->findOrCreateConversation(
                $account->role,
                $account->entity->id,
                $receiverType,
                $receiverId,
            );
        }

        $message = $this->chat->send(
            $conv->id,
            $account->role,
            $account->entity->id,
            $receiverType,
            $receiverId,
            $data['text'] ?? '',
            $data['type'] ?? 'text',
            $data['metadata'] ?? null,
        );

        $this->broadcastMessage($message);

        if (($data['type'] ?? 'text') === 'invite' && $account->isDoctor() && $receiverType === 'patient') {
            $link = $data['metadata']['link'] ?? null;
            if ($link) {
                Appointment::where('doctor_id', $account->entity->id)
                    ->where('patient_id', $receiverId)
                    ->where('type', 'telehealth')
                    ->where('date', '>=', now()->toDateString())
                    ->whereNotIn('status', ['cancelled', 'completed'])
                    ->orderBy('date')
                    ->orderBy('time')
                    ->first()
                    ?->update([
                        'meeting_link' => $link,
                        'meeting_platform' => $data['metadata']['platform'] ?? null,
                    ]);
            }
        }

        if ($message->text && !($receiverType === $account->role && $receiverId === $account->entity->id)) {
            $this->notifications->newMessage(
                $receiverType,
                $receiverId,
                $account->entity->name,
                $message->text,
            );
        }

        return response()->json([
            'id' => $message->id,
            'conversation_id' => $conv->id,
            'message' => $this->formatMessageRow($message, $account),
        ], 201);
    }

    public function startConversation(Request $request): JsonResponse
    {
        $account = $this->account($request);
        if (!$account->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $data = $request->validate([
            'receiver_type' => 'required|in:patient,doctor',
            'receiver_id' => 'required|integer',
            'text' => 'nullable|string',
        ]);

        $conv = $this->chat->findOrCreateConversation('admin', $account->entity->id, $data['receiver_type'], (int) $data['receiver_id']);
        $text = $data['text'] ?? 'Hello from MediBook support. How can we assist you today?';
        $msg = $this->chat->send($conv->id, 'admin', $account->entity->id, $data['receiver_type'], (int) $data['receiver_id'], $text);
        $this->broadcastMessage($msg);
        $this->notifications->newMessage(
            $data['receiver_type'],
            (int) $data['receiver_id'],
            $account->entity->name,
            $text,
        );

        return response()->json(['conversation_id' => $conv->id]);
    }

    private function authorizedConversation(MedibookAccount $account, int $conversationId): Conversation
    {
        return Conversation::whereHas('participants', fn ($q) => $q
            ->where('participant_type', $account->role)
            ->where('participant_id', $account->entity->id))
            ->with('participants')
            ->findOrFail($conversationId);
    }

    private function participantInfo(?string $type, int $id): array
    {
        return match ($type) {
            'patient' => ($p = Patient::find($id)) ? [
                'name' => $p->name, 'role' => 'Patient', 'initials' => $p->initials(),
            ] : ['name' => 'Patient', 'role' => 'Patient', 'initials' => 'PT'],
            'doctor' => ($d = Doctor::find($id)) ? [
                'name' => $d->name, 'role' => $d->specialty, 'initials' => $d->initials(),
            ] : ['name' => 'Doctor', 'role' => 'GP', 'initials' => 'DR'],
            'admin' => ($a = Admin::find($id)) ? [
                'name' => $a->name, 'role' => 'MediBook Support', 'initials' => $a->initials(),
            ] : ['name' => 'MediBook Support', 'role' => 'Support', 'initials' => 'MB'],
            default => ['name' => 'Unknown', 'role' => '', 'initials' => '??'],
        };
    }

    private function formatMessageRow(TelehealthMessage $m, MedibookAccount $account): array
    {
        return [
            'id' => $m->id,
            'sentAt' => $m->sent_at->timezone(config('app.timezone'))->toIso8601String(),
            'dateKey' => $m->sent_at->timezone(config('app.timezone'))->format('Y-m-d'),
            'dateLabel' => $m->sent_at->timezone(config('app.timezone'))->format('D, j M Y'),
            'from' => ($m->sender_type === $account->role && (int) $m->sender_id === (int) $account->entity->id)
                ? 'self' : 'other',
            'text' => $m->text,
            'type' => $m->type,
            'metadata' => $m->metadata,
            'time' => $m->sent_at->timezone(config('app.timezone'))->format('g:i A'),
        ];
    }

    private function broadcastMessage(TelehealthMessage $message): void
    {
        try {
            Http::timeout(2)->post(config('medibook.realtime_url') . '/broadcast', [
                'event' => 'new_message',
                'conversation_id' => $message->conversation_id,
                'message' => ['id' => $message->id, 'text' => $message->text],
            ]);
        } catch (\Throwable) {
        }
    }
}
