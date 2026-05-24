<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\MedibookAccount;
use App\Models\ScheduleSlot;
use App\Services\ActivityLog;
use App\Services\DoctorAvailabilityService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ScheduleController extends Controller
{
    public function __construct(private DoctorAvailabilityService $availability) {}

    private function account(Request $request): MedibookAccount
    {
        return $request->attributes->get('account');
    }

    public function index(Request $request): JsonResponse
    {
        $account = $this->account($request);
        if (!$account->isDoctor()) {
            return response()->json(['data' => []]);
        }

        $doctor = $account->entity;
        $start = $request->get('start', now()->startOfWeek()->toDateString());
        $end = $request->get('end', now()->endOfWeek()->toDateString());

        $data = $this->buildWeekGrid($doctor, $start, $end);

        return response()->json(['data' => $data]);
    }

    /**
     * Full Mon–Fri grid: working hours from default_hours, plus blocked/available/booked from DB and appointments.
     *
     * @return list<array<string, mixed>>
     */
    private function buildWeekGrid($doctor, string $start, string $end): array
    {
        $weekdayKeys = [
            Carbon::MONDAY => 'mon',
            Carbon::TUESDAY => 'tue',
            Carbon::WEDNESDAY => 'wed',
            Carbon::THURSDAY => 'thu',
            Carbon::FRIDAY => 'fri',
        ];

        $defaultHours = $doctor->default_hours ?? [];
        $byKey = [];

        $today = now()->toDateString();
        $cursor = Carbon::parse($start)->startOfDay();
        $endDate = Carbon::parse($end)->startOfDay();

        while ($cursor->lte($endDate)) {
            $dateStr = $cursor->toDateString();
            if (!$this->availability->isWeekend($dateStr)) {
                $weekKey = $weekdayKeys[$cursor->dayOfWeek] ?? null;
                $hours = ($weekKey && isset($defaultHours[$weekKey]))
                    ? $this->availability->hoursForDay($defaultHours[$weekKey])
                    : range(8, 18);

                if ($dateStr >= $today) {
                    foreach ($hours as $hour) {
                        $key = $this->slotKey($dateStr, $hour);
                        $byKey[$key] = [
                            'id' => 0,
                            'date' => $dateStr,
                            'hour' => $hour,
                            'type' => 'available',
                            'patient_name' => null,
                            'reason' => null,
                        ];
                    }
                }
            }
            $cursor->addDay();
        }

        $slots = ScheduleSlot::where('doctor_id', $doctor->id)
            ->whereBetween('date', [$start, $end])
            ->get();

        foreach ($slots as $s) {
            $dateStr = $s->date->format('Y-m-d');
            if ($this->availability->isWeekend($dateStr)) {
                continue;
            }
            $hour = (int) $s->hour;
            $key = $this->slotKey($dateStr, $hour);
            if (!isset($byKey[$key]) && $s->type !== 'booked') {
                continue;
            }
            $byKey[$key] = [
                'id' => $s->id,
                'date' => $dateStr,
                'hour' => $hour,
                'type' => $s->type,
                'patient_name' => $s->patient_name,
                'reason' => $s->reason,
            ];
        }

        $appointments = Appointment::with('patient')
            ->where('doctor_id', $doctor->id)
            ->whereBetween('date', [$start, $end])
            ->whereNotIn('status', ['cancelled'])
            ->get();

        foreach ($appointments as $appt) {
            $dateStr = $appt->date->format('Y-m-d');
            if ($this->availability->isWeekend($dateStr)) {
                continue;
            }
            $hour = (int) Carbon::parse($appt->time)->format('G');
            $key = $this->slotKey($dateStr, $hour);
            $byKey[$key] = [
                'id' => $byKey[$key]['id'] ?? -$appt->id,
                'date' => $dateStr,
                'hour' => $hour,
                'type' => 'booked',
                'patient_name' => $appt->patient?->name ?? 'Patient',
                'reason' => $appt->reason ?? 'Consultation',
            ];
        }

        return collect($byKey)
            ->sortBy(fn ($row) => $row['date'] . str_pad((string) $row['hour'], 2, '0', STR_PAD_LEFT))
            ->values()
            ->all();
    }

    public function upsert(Request $request): JsonResponse
    {
        $account = $this->account($request);
        if (!$account->isDoctor()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $doctor = $account->entity;
        $data = $request->validate([
            'date' => 'required|date',
            'hour' => 'required|integer|min:8|max:18',
            'type' => 'required|in:available,blocked',
        ]);

        if ($this->availability->isWeekend($data['date'])) {
            return response()->json(['message' => 'Weekend appointments are not available.'], 422);
        }

        if ($data['date'] < now()->toDateString()) {
            return response()->json(['message' => 'Cannot change slots on past dates.'], 422);
        }

        $existing = ScheduleSlot::where('doctor_id', $doctor->id)
            ->where('date', $data['date'])
            ->where('hour', $data['hour'])
            ->first();

        if ($existing?->type === 'booked') {
            return response()->json(['message' => 'This slot has a patient appointment.'], 422);
        }

        if ($data['type'] === 'blocked') {
            ScheduleSlot::updateOrCreate(
                ['doctor_id' => $doctor->id, 'date' => $data['date'], 'hour' => $data['hour']],
                ['type' => 'blocked', 'patient_name' => null, 'reason' => null]
            );
        } else {
            ScheduleSlot::updateOrCreate(
                ['doctor_id' => $doctor->id, 'date' => $data['date'], 'hour' => $data['hour']],
                ['type' => 'available', 'patient_name' => null, 'reason' => null]
            );
        }

        ActivityLog::record(
            $request,
            'Schedule slot ' . $data['type'],
            "{$data['date']} at {$data['hour']}:00"
        );

        return response()->json(['message' => 'Updated']);
    }

    private function slotKey(string $date, int $hour): string
    {
        return $date . '-' . $hour;
    }
}
