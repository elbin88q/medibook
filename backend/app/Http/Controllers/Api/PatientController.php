<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Invoice;
use App\Models\MedicalRecord;
use App\Models\MedibookAccount;
use App\Models\Patient;
use App\Services\ActivityLog;
use App\Support\AuthUserFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PatientController extends Controller
{
    private function account(Request $request): MedibookAccount
    {
        return $request->attributes->get('account');
    }

    public function dashboard(Request $request): JsonResponse
    {
        $patient = $this->account($request)->entity;

        $upcoming = Appointment::with('doctor')
            ->where('patient_id', $patient->id)
            ->where('date', '>=', now()->toDateString())
            ->whereNotIn('status', ['cancelled', 'completed'])
            ->orderBy('date')
            ->limit(5)
            ->get();

        $records = MedicalRecord::where('patient_id', $patient->id)
            ->latest('date')
            ->limit(3)
            ->get();

        return response()->json([
            'stats' => [
                'upcomingAppointments' => Appointment::where('patient_id', $patient->id)
                    ->where('date', '>=', now()->toDateString())
                    ->whereNotIn('status', ['cancelled'])->count(),
                'medicalRecords' => MedicalRecord::where('patient_id', $patient->id)->count(),
                'unreadMessages' => 0,
                'pendingPayments' => Invoice::where('patient_id', $patient->id)->where('status', 'pending')->count(),
            ],
            'appointments' => $upcoming->map(fn ($a) => [
                'id' => $a->id,
                'doctor' => $a->doctor?->name,
                'date' => $a->date->format('D, j M Y'),
                'time' => $a->time,
                'type' => $a->type,
                'status' => $a->status,
                'location' => $a->doctor?->clinic_name,
                'meetingLink' => $a->meeting_link,
                'meetingPlatform' => $a->meeting_platform,
            ]),
            'records' => $records->map(fn ($r) => [
                'id' => $r->id,
                'type' => $r->type,
                'title' => $r->title,
                'date' => $r->date->format('j M Y'),
            ]),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $account = $this->account($request);
        if (!$account->isPatient()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $patient = $account->entity;
        $data = $request->validate([
            'name' => 'sometimes|string',
            'phone' => 'nullable|string',
            'password' => 'nullable|string|min:8',
            'age' => 'nullable|integer|min:0|max:120',
            'gender' => 'nullable|string|max:32',
            'date_of_birth' => 'nullable|date',
            'address' => 'nullable|string',
            'medicare_number' => 'nullable|string',
            'emergency_contact_name' => 'nullable|string',
            'emergency_contact_phone' => 'nullable|string',
            'blood_type' => 'nullable|string',
            'allergies' => 'nullable|array',
            'conditions' => 'nullable|array',
            'notification_prefs' => 'nullable|array',
        ]);

        if (!$request->filled('password')) {
            unset($data['password']);
        }

        if (array_key_exists('age', $data) && $data['age'] !== null) {
            $data['age'] = (int) $data['age'];
        }

        $patient->update($data);
        $account = $this->account($request);

        return response()->json([
            'message' => 'Profile updated',
            'user' => AuthUserFormatter::fromAccount(
                new MedibookAccount($patient->fresh(), $account->role)
            ),
        ]);
    }

    public function showPatient(Request $request, int $id): JsonResponse
    {
        $account = $this->account($request);
        if (!$account->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $patient = Patient::findOrFail($id);

        return response()->json([
            ...$patient->only([
                'id', 'name', 'email', 'phone', 'age', 'gender', 'date_of_birth', 'address',
                'medicare_number', 'emergency_contact_name', 'emergency_contact_phone',
                'blood_type', 'allergies', 'conditions', 'status',
            ]),
            'joined' => $patient->created_at->format('j M Y'),
            'appointments' => Appointment::where('patient_id', $patient->id)->count(),
        ]);
    }

    public function doctorPatients(Request $request): JsonResponse
    {
        $account = $this->account($request);
        $doctor = $account->entity;
        if (!$account->isDoctor()) {
            return response()->json(['data' => []]);
        }

        $patientIds = Appointment::where('doctor_id', $doctor->id)->distinct()->pluck('patient_id');

        $patients = Patient::whereIn('id', $patientIds)
            ->when($request->filled('search'), fn ($q) => $q->where('name', 'like', '%' . $request->search . '%'))
            ->get()
            ->map(function ($p) use ($doctor) {
                $next = Appointment::where('doctor_id', $doctor->id)
                    ->where('patient_id', $p->id)
                    ->where('date', '>=', now()->toDateString())
                    ->orderBy('date')
                    ->first();

                $visits = Appointment::where('doctor_id', $doctor->id)
                    ->where('patient_id', $p->id)
                    ->whereNotIn('status', ['cancelled'])
                    ->count();

                return [
                    'id' => $p->id,
                    'name' => $p->name,
                    'email' => $p->email,
                    'phone' => $p->phone,
                    'avatar' => $p->initials(),
                    'age' => $p->age,
                    'gender' => $p->gender,
                    'bloodType' => $p->blood_type ?? 'Unknown',
                    'medicare' => $p->medicare_number ?? '—',
                    'allergies' => $p->allergies ?? [],
                    'conditions' => $p->conditions ?? [],
                    'visits' => $visits,
                    'nextAppointment' => $next
                        ? $next->date->format('j M Y') . ' at ' . $next->time
                        : 'None scheduled',
                ];
            });

        return response()->json(['data' => $patients]);
    }

    public function updateDoctorPatient(Request $request, int $id): JsonResponse
    {
        $account = $this->account($request);
        if (!$account->isDoctor()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $doctor = $account->entity;
        $hasRelationship = Appointment::where('doctor_id', $doctor->id)
            ->where('patient_id', $id)
            ->whereNotIn('status', ['cancelled'])
            ->exists();

        if (!$hasRelationship) {
            return response()->json(['message' => 'You can only update patients you have appointments with.'], 403);
        }

        $data = $request->validate([
            'allergies' => 'nullable|array',
            'allergies.*' => 'string|max:120',
            'conditions' => 'nullable|array',
            'conditions.*' => 'string|max:120',
        ]);

        $patient = Patient::findOrFail($id);
        $patient->update([
            'allergies' => $data['allergies'] ?? [],
            'conditions' => $data['conditions'] ?? [],
        ]);

        ActivityLog::record(
            $request,
            "Updated health information for patient {$patient->name}",
            'Allergies and/or conditions'
        );

        return response()->json([
            'message' => 'Patient health information updated',
            'allergies' => $patient->fresh()->allergies ?? [],
            'conditions' => $patient->fresh()->conditions ?? [],
        ]);
    }

    public function doctorDashboard(Request $request): JsonResponse
    {
        $account = $this->account($request);
        $doctor = $account->entity;
        if (!$account->isDoctor()) {
            return response()->json(['error' => 'Doctor profile not found'], 404);
        }

        $today = now()->toDateString();
        $todayAppts = Appointment::with('patient')
            ->where('doctor_id', $doctor->id)
            ->where('date', $today)
            ->whereNotIn('status', ['cancelled'])
            ->orderBy('time')
            ->get();

        $weekly = [];
        $days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        foreach (range(0, 6) as $i) {
            $date = now()->startOfWeek()->addDays($i);
            $weekly[] = [
                'day' => $days[$i],
                'appointments' => Appointment::where('doctor_id', $doctor->id)
                    ->where('date', $date->toDateString())
                    ->count(),
            ];
        }

        $patientCount = Appointment::where('doctor_id', $doctor->id)->distinct('patient_id')->count('patient_id');

        $unreadMessages = \App\Models\TelehealthMessage::where('receiver_type', 'doctor')
            ->where('receiver_id', $doctor->id)
            ->where('read', false)
            ->count();

        return response()->json([
            'todayAppointments' => $todayAppts->map(fn ($a) => [
                'id' => $a->id,
                'patient' => $a->patient->name,
                'patientInitials' => $a->patient->initials(),
                'time' => $a->time,
                'type' => $a->type,
                'reason' => $a->reason ?? 'Consultation',
                'status' => $a->status === 'completed' ? 'completed' : 'upcoming',
            ]),
            'stats' => [
                'todayAppointments' => $todayAppts->count(),
                'totalPatients' => $patientCount,
                'unreadMessages' => $unreadMessages,
                'prescriptionsThisMonth' => \App\Models\Prescription::where('doctor_id', $doctor->id)
                    ->where('issued_at', '>=', now()->startOfMonth())->count(),
            ],
            'weeklyChart' => $weekly,
        ]);
    }

    public function doctorNavBadges(Request $request): JsonResponse
    {
        $account = $this->account($request);
        if (!$account->isDoctor()) {
            return response()->json(['badges' => ['appointments' => 0]]);
        }

        return response()->json([
            'badges' => $this->computeDoctorNavBadges($account->entity),
        ]);
    }

    public function acknowledgeDoctorNavBadge(Request $request): JsonResponse
    {
        $account = $this->account($request);
        if (!$account->isDoctor()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $data = $request->validate([
            'section' => 'required|in:appointments',
        ]);

        $doctor = $account->entity;
        $seen = $doctor->nav_badges_seen ?? [];
        $seen[$data['section']] = $this->doctorUpcomingAppointmentsCount($doctor);
        $doctor->update(['nav_badges_seen' => $seen]);

        return response()->json([
            'message' => 'ok',
            'badges' => $this->computeDoctorNavBadges($doctor->fresh()),
        ]);
    }

    private function doctorUpcomingAppointmentsCount(\App\Models\Doctor $doctor): int
    {
        $today = now()->toDateString();

        return Appointment::where('doctor_id', $doctor->id)
            ->where('date', '>=', $today)
            ->where('date', '<=', now()->addDays(14)->toDateString())
            ->whereNotIn('status', ['cancelled', 'completed'])
            ->count();
    }

    /**
     * @return array{appointments: int}
     */
    private function computeDoctorNavBadges(\App\Models\Doctor $doctor): array
    {
        $seen = $doctor->nav_badges_seen ?? [];
        $current = $this->doctorUpcomingAppointmentsCount($doctor);
        $baseline = $seen['appointments'] ?? null;

        if ($baseline === null) {
            return ['appointments' => $current];
        }

        if (is_string($baseline) && preg_match('/\d{4}-\d{2}-\d{2}/', $baseline)) {
            return ['appointments' => $current];
        }

        return ['appointments' => max(0, $current - (int) $baseline)];
    }
}
