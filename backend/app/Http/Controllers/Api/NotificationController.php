<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppNotification;
use App\Models\MedibookAccount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $account = $request->attributes->get('account');
        if (!$account instanceof MedibookAccount) {
            return response()->json(['data' => []]);
        }

        $query = AppNotification::where('account_type', $account->role)
            ->where('account_id', $account->entity->id);

        if ($request->filled('type') && $request->type !== 'all') {
            $query->where('type', $request->type);
        }

        return response()->json([
            'data' => $query->orderByDesc('created_at')->get()->map(fn ($n) => [
                'id' => $n->id,
                'type' => $n->type,
                'title' => $n->title,
                'message' => $n->message,
                'priority' => $n->priority,
                'read' => $n->read,
                'time' => $n->created_at->diffForHumans(),
            ]),
        ]);
    }

    public function markRead(Request $request, int $id): JsonResponse
    {
        $account = $request->attributes->get('account');
        AppNotification::where('account_type', $account->role)
            ->where('account_id', $account->entity->id)
            ->where('id', $id)
            ->update(['read' => true]);

        return response()->json(['message' => 'ok']);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        $account = $request->attributes->get('account');
        if (!$account instanceof MedibookAccount) {
            return response()->json(['message' => 'ok', 'updated' => 0]);
        }

        $updated = AppNotification::where('account_type', $account->role)
            ->where('account_id', $account->entity->id)
            ->where('read', false)
            ->update(['read' => true]);

        return response()->json(['message' => 'ok', 'updated' => $updated]);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        $account = $request->attributes->get('account');
        if (!$account instanceof MedibookAccount) {
            return response()->json(['count' => 0]);
        }

        $count = AppNotification::where('account_type', $account->role)
            ->where('account_id', $account->entity->id)
            ->where('read', false)
            ->count();

        return response()->json(['count' => $count]);
    }
}
