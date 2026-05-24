<?php

namespace App\Services;

use App\Models\DoctorApplication;
use App\Models\DoctorApplicationAction;
use App\Models\SystemLog;

class DoctorApplicationAudit
{
    /**
     * @param  array{
     *   from_status?: string|null,
     *   to_status?: string|null,
     *   actor_type?: string,
     *   actor_id?: int|null,
     *   actor_name?: string|null,
     *   notes?: string|null,
     *   ip?: string|null,
     * }  $context
     */
    public static function record(DoctorApplication $application, string $action, array $context = []): DoctorApplicationAction
    {
        $entry = DoctorApplicationAction::create([
            'doctor_application_id' => $application->id,
            'action' => $action,
            'from_status' => $context['from_status'] ?? null,
            'to_status' => $context['to_status'] ?? null,
            'actor_type' => $context['actor_type'] ?? 'system',
            'actor_id' => $context['actor_id'] ?? null,
            'actor_name' => $context['actor_name'] ?? null,
            'notes' => $context['notes'] ?? null,
            'ip' => $context['ip'] ?? null,
        ]);

        $applicant = $application->name;
        $detail = self::describeAction($action, $context['from_status'] ?? null, $context['to_status'] ?? null);
        $actor = $context['actor_name'] ?? 'System';

        SystemLog::create([
            'level' => in_array($action, ['rejected'], true) ? 'warning' : 'info',
            'action' => "Doctor application #{$application->id} ({$applicant}): {$detail}",
            'actor' => $actor,
            'ip' => $context['ip'] ?? null,
            'details' => $context['notes'] ?? null,
        ]);

        return $entry;
    }

    private static function describeAction(string $action, ?string $from, ?string $to): string
    {
        return match ($action) {
            'submitted' => 'Application submitted',
            'approved' => 'Approved' . ($from ? " (from {$from})" : ''),
            'rejected' => 'Rejected' . ($from ? " (from {$from})" : ''),
            'more_info' => 'More information requested',
            default => ucfirst(str_replace('_', ' ', $action)) . ($to ? " → {$to}" : ''),
        };
    }
}
