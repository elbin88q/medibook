<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Invoice;
use App\Models\MedibookAccount;
use App\Models\Patient;
use App\Models\ScheduleSlot;
use App\Services\ActivityLog;
use App\Services\ChatService;
use App\Services\DoctorAvailabilityService;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AppointmentController extends Controller
{
    public function __construct(
        private ChatService $chat,
        private NotificationService $notifications,
        private DoctorAvailabilityService $availability,
    ) {}

    private function account(Request $request): MedibookAccount
    {
        return $request->attributes->get('account');
    }

    public function index(Request $request): JsonResponse
    {
        $account = $this->account($request);
        $query = Appointment::with(['patient', 'doctor']);

        if ($account->isPatient()) {
            $query->where('patient_id', $account->entity->id);
        } elseif ($account->isDoctor()) {
            $query->where('doctor_id', $account->entity->id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        $appointments = $query->orderByDesc('created_at')->get();

        if ($request->filled('tab')) {
            $appointments = $appointments
                ->filter(fn (Appointment $a) => $this->tabMatches($a, $request->tab))
                ->values();
        }

        $payload = ['data' => $appointments->map(fn ($a) => $this->format($a))];

        if ($request->boolean('include_counts')) {
            if ($account->isPatient()) {
                $payload['counts'] = $this->patientAppointmentCounts($account->entity->id);
            } elseif ($account->isDoctor()) {
                $payload['counts'] = $this->doctorAppointmentCounts($account->entity->id);
            }
        }

        return response()->json($payload);
    }

    public function store(Request $request): JsonResponse
    {
        $account = $this->account($request);
        if (!$account->isPatient()) {
            return response()->json(['message' => 'Only patients can book appointments'], 403);
        }

        $data = $request->validate([
            'doctor_id' => 'required|exists:doctors,id',
            'date' => 'required|date|after_or_equal:today',
            'time' => 'required|string',
            'type' => 'required|in:in-person,telehealth,phone',
            'reason' => 'nullable|string',
        ]);

        $patient = $account->entity;
        $doctor = Doctor::findOrFail($data['doctor_id']);
        $hour = $this->parseHour($data['time']);

        if ($this->availability->isWeekend($data['date'])) {
            return response()->json(['message' => 'Appointments are not available on weekends.'], 422);
        }

        if (!$this->availability->isBookable($doctor, $data['date'], $hour)) {
            return response()->json([
                'message' => 'This time is not available. It may be blocked, already booked, or outside the doctor\'s working hours.',
            ], 422);
        }

        ScheduleSlot::updateOrCreate(
            [
                'doctor_id' => $doctor->id,
                'date' => $data['date'],
                'hour' => $hour,
            ],
            [
                'type' => 'booked',
                'patient_name' => $patient->name,
                'reason' => $data['reason'] ?? 'Consultation',
            ]
        );

        $appt = Appointment::create([
            'patient_id' => $patient->id,
            'doctor_id' => $doctor->id,
            'date' => $data['date'],
            'time' => $data['time'],
            'type' => $data['type'],
            'reason' => $data['reason'] ?? null,
            'status' => 'confirmed',
            'fee' => $doctor->bulk_billing ? 0 : (float) $doctor->consultation_fee,
        ]);

        $this->chat->welcomeAppointment($patient, $doctor);
        $this->notifications->appointmentBooked(
            $patient->id,
            $patient->name,
            $doctor->id,
            $doctor->name,
            $appt->date->format('j M Y'),
            $appt->time,
        );

        $fee = (float) $appt->fee;
        $isBulk = $fee <= 0;
        $bulkRebate = (float) config('medibook.bulk_rebate', 41.40);
        Invoice::create([
            'patient_id' => $patient->id,
            'appointment_id' => $appt->id,
            'invoice_number' => 'INV-' . now()->format('Y') . '-' . str_pad((string) $appt->id, 5, '0', STR_PAD_LEFT),
            'amount' => $isBulk ? $bulkRebate : $fee,
            'type' => $isBulk ? 'bulk' : 'private',
            'status' => $isBulk ? 'paid' : 'pending',
            'issued_at' => now(),
        ]);

        return response()->json($this->format($appt->fresh(['patient', 'doctor'])), 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $appt = $this->authorizeAppointment($request, $id);

        return response()->json($this->format($appt->load(['patient', 'doctor'])));
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $appt = $this->authorizeAppointment($request, $id);
        $data = $request->validate([
            'status' => 'sometimes|in:confirmed,upcoming,completed,cancelled,no-show',
            'date' => 'sometimes|date|after_or_equal:today',
            'time' => 'sometimes|string',
            'notes' => 'nullable|string',
        ]);

        $oldDate = $appt->date->toDateString();
        $oldHour = $this->parseHour($appt->time);
        $rescheduling = isset($data['date']) || isset($data['time']);

        if ($rescheduling) {
            $newDate = $data['date'] ?? $oldDate;
            $newTime = $data['time'] ?? $appt->time;
            $newHour = $this->parseHour($newTime);
            $doctor = Doctor::findOrFail($appt->doctor_id);

            if ($this->availability->isWeekend($newDate)) {
                return response()->json(['message' => 'Appointments are not available on weekends.'], 422);
            }

            if ($newDate !== $oldDate || $newHour !== $oldHour) {
                if (!$this->availability->isBookable($doctor, $newDate, $newHour)) {
                    return response()->json([
                        'message' => 'This time is not available. It may be blocked, already booked, or outside the doctor\'s working hours.',
                    ], 422);
                }

                $this->releaseBookedSlot($appt->doctor_id, $oldDate, $oldHour);
                ScheduleSlot::updateOrCreate(
                    [
                        'doctor_id' => $appt->doctor_id,
                        'date' => $newDate,
                        'hour' => $newHour,
                    ],
                    [
                        'type' => 'booked',
                        'patient_name' => $appt->patient?->name,
                        'reason' => $appt->reason ?? 'Consultation',
                    ]
                );
                $data['date'] = $newDate;
                $data['time'] = $newTime;
            }
        }

        $account = $this->account($request);
        $appt->update($data);
        $appt->refresh();

        if (isset($data['status']) && $data['status'] === 'cancelled') {
            $this->releaseBookedSlot($appt->doctor_id, $appt->date->toDateString(), $this->parseHour($appt->time));
        }

        if ($account->isDoctor()) {
            $ref = $appt->reference ?? ('#' . $appt->id);
            $patientName = $appt->patient?->name ?? 'patient';
            if (isset($data['status'])) {
                ActivityLog::record(
                    $request,
                    "Appointment {$ref} marked {$data['status']}",
                    "Patient: {$patientName}"
                );
            } elseif ($rescheduling) {
                ActivityLog::record(
                    $request,
                    "Appointment {$ref} rescheduled",
                    "Patient: {$patientName}; new: {$appt->date->format('j M Y')} {$appt->time}"
                );
            } elseif (array_key_exists('notes', $data)) {
                ActivityLog::record(
                    $request,
                    "Appointment {$ref} notes updated",
                    "Patient: {$patientName}"
                );
            }
        }

        return response()->json($this->format($appt->fresh(['patient', 'doctor'])));
    }

    public function adminIndex(Request $request): JsonResponse
    {
        $query = Appointment::with(['patient', 'doctor']);
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('search')) {
            $s = '%' . $request->search . '%';
            $query->where(function ($q) use ($s) {
                $q->where('reference', 'like', $s)
                    ->orWhereHas('patient', fn ($p) => $p->where('name', 'like', $s))
                    ->orWhereHas('doctor', fn ($d) => $d->where('name', 'like', $s));
            });
        }

        $appointments = $query->orderByDesc('created_at')->get();
        $invoices = Invoice::whereIn('appointment_id', $appointments->pluck('id'))
            ->get()
            ->keyBy('appointment_id');

        return response()->json([
            'data' => $appointments->map(
                fn ($a) => $this->format($a, true, $invoices->get($a->id))
            ),
        ]);
    }

    private function authorizeAppointment(Request $request, int $id): Appointment
    {
        $appt = Appointment::findOrFail($id);
        $account = $this->account($request);
        if ($account->isAdmin()) {
            return $appt;
        }
        if ($account->isPatient() && $appt->patient_id === $account->entity->id) {
            return $appt;
        }
        if ($account->isDoctor() && $appt->doctor_id === $account->entity->id) {
            return $appt;
        }
        abort(403);
    }

    private function parseHour(string $time): int
    {
        return (int) Carbon::parse($time)->format('G');
    }

    private function releaseBookedSlot(int $doctorId, string $date, int $hour): void
    {
        ScheduleSlot::where('doctor_id', $doctorId)
            ->where('date', $date)
            ->where('hour', $hour)
            ->where('type', 'booked')
            ->update([
                'type' => 'available',
                'patient_name' => null,
                'reason' => null,
            ]);
    }

    private function format(Appointment $a, bool $admin = false, ?Invoice $invoice = null): array
    {
        $isBulk = (float) $a->fee <= 0;
        $payload = [
            'id' => $a->id,
            'reference' => $a->reference ?? ('MBK-' . $a->created_at?->format('Y') . '-' . str_pad((string) $a->id, 5, '0', STR_PAD_LEFT)),
            'patientId' => $a->patient_id,
            'patient' => $a->patient?->name,
            'doctorId' => $a->doctor_id,
            'doctor' => $a->doctor?->name ?? 'Doctor',
            'doctorInitials' => $a->doctor?->initials() ?? 'DR',
            'patientInitials' => $a->patient?->initials() ?? 'PT',
            'date' => $a->date->format('Y-m-d'),
            'dateLabel' => $a->date->format('D, j M Y'),
            'time' => $a->time,
            'type' => $a->type,
            'reason' => $a->reason,
            'status' => $this->mapStatus($a),
            'notes' => $a->notes,
            'fee' => $a->fee,
            'isBulkBilling' => $isBulk,
            'meetingLink' => $a->meeting_link,
            'meetingPlatform' => $a->meeting_platform,
        ];

        if ($admin) {
            $payload['feeLabel'] = $isBulk ? 'Bulk Billing' : '$' . number_format((float) $a->fee, 2);
            $payload['paymentLabel'] = $isBulk
                ? 'Bulk Billing'
                : ($invoice?->status === 'paid' ? 'Paid' : 'Pending');
        }

        return $payload;
    }

    private function doctorAppointmentCounts(int $doctorId): array
    {
        $all = Appointment::where('doctor_id', $doctorId)->get();

        return [
            'today' => $all->filter(fn (Appointment $a) => $this->tabMatches($a, 'today'))->count(),
            'upcoming' => $all->filter(fn (Appointment $a) => $this->tabMatches($a, 'upcoming'))->count(),
            'past' => $all->filter(fn (Appointment $a) => $this->tabMatches($a, 'past'))->count(),
            'cancelled' => $all->filter(fn (Appointment $a) => $this->tabMatches($a, 'cancelled'))->count(),
        ];
    }

    private function patientAppointmentCounts(int $patientId): array
    {
        $all = Appointment::where('patient_id', $patientId)->get();

        return [
            'upcoming' => $all->filter(fn (Appointment $a) => $this->tabMatches($a, 'upcoming'))->count(),
            'past' => $all->filter(fn (Appointment $a) => $this->tabMatches($a, 'past'))->count(),
            'cancelled' => $all->filter(fn (Appointment $a) => $this->tabMatches($a, 'cancelled'))->count(),
        ];
    }

    private function appointmentAt(Appointment $a): Carbon
    {
        try {
            return Carbon::parse($a->date->format('Y-m-d') . ' ' . $a->time);
        } catch (\Throwable) {
            return $a->date->copy()->endOfDay();
        }
    }

    private function isPastByTime(Appointment $a): bool
    {
        if ($a->status === 'completed') {
            return true;
        }

        return $this->appointmentAt($a)->lt(now());
    }

    private function tabMatches(Appointment $a, string $tab): bool
    {
        return match ($tab) {
            'cancelled' => $a->status === 'cancelled',
            'past' => $a->status !== 'cancelled'
                && ($a->status === 'completed' || $this->isPastByTime($a)),
            'today' => $a->status !== 'cancelled'
                && $a->status !== 'completed'
                && $a->date->isToday()
                && !$this->isPastByTime($a),
            'upcoming' => $a->status !== 'cancelled'
                && $a->status !== 'completed'
                && !$this->isPastByTime($a),
            default => true,
        };
    }

    private function mapStatus(Appointment $a): string
    {
        if ($a->status === 'cancelled') {
            return 'cancelled';
        }
        if ($a->status === 'completed') {
            return 'completed';
        }
        if ($a->status === 'no-show') {
            return 'no-show';
        }
        if ($this->appointmentAt($a)->lt(now())) {
            return 'past';
        }
        if ($a->date->isToday()) {
            return 'today';
        }

        return $a->status === 'confirmed' ? 'confirmed' : 'upcoming';
    }
}
