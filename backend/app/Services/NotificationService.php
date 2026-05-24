<?php

namespace App\Services;

use App\Models\AppNotification;

class NotificationService
{
    public function notify(
        string $accountType,
        int $accountId,
        string $type,
        string $title,
        string $message,
        string $priority = 'normal',
    ): AppNotification {
        return AppNotification::create([
            'account_type' => $accountType,
            'account_id' => $accountId,
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'priority' => $priority,
            'read' => false,
        ]);
    }

    public function appointmentBooked(
        int $patientId,
        string $patientName,
        int $doctorId,
        string $doctorName,
        string $date,
        string $time,
    ): void {
        $when = "{$date} at {$time}";
        $this->notify(
            'patient',
            $patientId,
            'appointments',
            'Appointment confirmed',
            "Your appointment with {$doctorName} is confirmed for {$when}.",
            'high',
        );
        $this->notify(
            'doctor',
            $doctorId,
            'appointments',
            'New appointment booked',
            "{$patientName} booked an appointment for {$when}.",
            'high',
        );
    }

    public function newMessage(
        string $receiverType,
        int $receiverId,
        string $senderName,
        string $preview,
    ): void {
        $this->notify(
            $receiverType,
            $receiverId,
            'messages',
            "New message from {$senderName}",
            mb_strlen($preview) > 120 ? mb_substr($preview, 0, 117) . '...' : $preview,
            'normal',
        );
    }
}
