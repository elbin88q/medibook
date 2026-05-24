<?php

namespace App\Services;

use App\Models\Admin;
use App\Models\Conversation;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\TelehealthMessage;
use Illuminate\Support\Facades\DB;

class ChatService
{
    public function findOrCreateConversation(string $typeA, int $idA, string $typeB, int $idB): Conversation
    {
        $existing = Conversation::whereHas('participants', fn ($q) => $q
            ->where('participant_type', $typeA)->where('participant_id', $idA))
            ->whereHas('participants', fn ($q) => $q
                ->where('participant_type', $typeB)->where('participant_id', $idB))
            ->first();

        if ($existing) {
            return $existing;
        }

        return DB::transaction(function () use ($typeA, $idA, $typeB, $idB) {
            $conv = Conversation::create([]);
            $conv->participants()->createMany([
                ['participant_type' => $typeA, 'participant_id' => $idA],
                ['participant_type' => $typeB, 'participant_id' => $idB],
            ]);

            return $conv;
        });
    }

    public function send(
        int $conversationId,
        string $senderType,
        int $senderId,
        string $receiverType,
        int $receiverId,
        string $text,
        string $type = 'text',
        ?array $metadata = null,
    ): TelehealthMessage {
        return TelehealthMessage::create([
            'conversation_id' => $conversationId,
            'sender_type' => $senderType,
            'sender_id' => $senderId,
            'receiver_type' => $receiverType,
            'receiver_id' => $receiverId,
            'text' => $text,
            'type' => $type,
            'metadata' => $metadata,
            'sent_at' => now(),
        ]);
    }

    public function welcomeDoctor(Doctor $doctor): void
    {
        $admin = Admin::first();
        if (!$admin) {
            return;
        }

        $text = 'Welcome to MediBook GP! Your practitioner account is active. You can message patients after they book with you. Contact us here for platform support or verification questions anytime.';

        $conv = $this->findOrCreateConversation('doctor', $doctor->id, 'admin', $admin->id);
        $exists = TelehealthMessage::where('conversation_id', $conv->id)
            ->where('sender_type', 'admin')
            ->where('receiver_type', 'doctor')
            ->where('receiver_id', $doctor->id)
            ->where('text', 'like', '%Welcome to MediBook GP%')
            ->exists();

        if (!$exists) {
            $this->send($conv->id, 'admin', $admin->id, 'doctor', $doctor->id, $text);
        }
    }

    public function welcomeDoctors(): void
    {
        Doctor::where('status', 'active')->each(fn (Doctor $doctor) => $this->welcomeDoctor($doctor));
    }

    public function welcomePatient(Patient $patient): void
    {
        $admin = Admin::first();
        if (!$admin) {
            return;
        }

        $conv = $this->findOrCreateConversation('patient', $patient->id, 'admin', $admin->id);
        $this->send(
            $conv->id,
            'admin',
            $admin->id,
            'patient',
            $patient->id,
            'Welcome to MediBook GP! We are glad you joined. If you have any trouble booking or using the platform, contact us here anytime.',
        );
    }

    public function welcomeAppointment(Patient $patient, Doctor $doctor): void
    {
        $conv = $this->findOrCreateConversation('patient', $patient->id, 'doctor', $doctor->id);
        $displayName = self::doctorDisplayName($doctor->name);
        $this->send(
            $conv->id,
            'doctor',
            $doctor->id,
            'patient',
            $patient->id,
            "Hello {$patient->name}, thank you for booking with me. I am Dr. {$displayName}. Message me here if you need assistance before your appointment.",
        );
    }

    /** Avoid "Dr. Dr. Sarah Mitchell" when the stored name already includes a title. */
    public static function doctorDisplayName(string $name): string
    {
        return trim((string) preg_replace('/^Dr\.?\s+/i', '', trim($name)));
    }

    public function canMessage(string $senderType, int $senderId, string $receiverType, int $receiverId): bool
    {
        if ($senderType === 'admin' || $receiverType === 'admin') {
            return true;
        }

        if ($senderType === 'patient' && $receiverType === 'doctor') {
            return $this->hasAppointmentTogether($senderId, $receiverId);
        }

        if ($senderType === 'doctor' && $receiverType === 'patient') {
            return $this->hasAppointmentTogether($receiverId, $senderId);
        }

        return false;
    }

    private function hasAppointmentTogether(int $patientId, int $doctorId): bool
    {
        return DB::table('appointments')
            ->where('patient_id', $patientId)
            ->where('doctor_id', $doctorId)
            ->whereNotIn('status', ['cancelled'])
            ->exists();
    }
}
