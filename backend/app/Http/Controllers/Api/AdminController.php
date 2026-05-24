<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\DoctorApplication;
use App\Models\Invoice;
use App\Models\MedibookAccount;
use App\Models\Patient;
use App\Models\DoctorApplicationAction;
use App\Models\SystemLog;
use App\Services\ChatService;
use App\Services\DoctorApplicationAudit;
use App\Support\AuthUserFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminController extends Controller
{
    public function __construct(private ChatService $chat) {}

    private function account(Request $request): MedibookAccount
    {
        return $request->attributes->get('account');
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $account = $this->account($request);
        if (!$account->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $admin = $account->entity;
        $data = $request->validate([
            'name' => 'sometimes|string|max:255',
            'password' => 'nullable|string|min:8',
        ]);

        if (!$request->filled('password')) {
            unset($data['password']);
        }

        $admin->update($data);

        return response()->json([
            'message' => 'Profile updated',
            'user' => AuthUserFormatter::fromAccount(new MedibookAccount($admin->fresh(), 'admin')),
        ]);
    }

    private function bulkRebate(): float
    {
        return (float) config('medibook.bulk_rebate', 41.40);
    }

    private function effectiveInvoiceAmount(Invoice $invoice): float
    {
        $amount = (float) $invoice->amount;
        if ($invoice->type === 'bulk' && $amount <= 0) {
            return $this->bulkRebate();
        }

        return $amount;
    }

    private function formatInvoice(Invoice $i): array
    {
        return [
            'id' => $i->id,
            'invoiceNumber' => $i->invoice_number ?? ('INV-' . $i->id),
            'patient' => $i->patient?->name ?? 'Patient',
            'doctor' => $i->appointment?->doctor?->name ?? '—',
            'amount' => $this->effectiveInvoiceAmount($i),
            'type' => $i->type,
            'status' => $i->status,
            'issuedAt' => $i->issued_at->format('j M Y'),
            'appointmentDate' => $i->appointment?->date?->format('j M Y'),
        ];
    }

    public function dashboard(): JsonResponse
    {
        $paidInvoices = Invoice::where('status', 'paid')->get();
        $totalRevenue = $paidInvoices->sum(fn (Invoice $i) => $this->effectiveInvoiceAmount($i));

        $revenueChart = Invoice::where('status', 'paid')
            ->where('issued_at', '>=', now()->subMonths(6))
            ->get()
            ->groupBy(fn (Invoice $i) => $i->issued_at->format('Y-m'))
            ->sortKeys()
            ->map(fn ($group, $ym) => [
                'month' => $group->first()->issued_at->format('M'),
                'revenue' => round($group->sum(fn (Invoice $i) => $this->effectiveInvoiceAmount($i)), 2),
                'appointments' => $group->count(),
            ])
            ->values();

        return response()->json([
            'stats' => [
                'patients' => Patient::count(),
                'doctors' => Doctor::count(),
                'activeDoctors' => Doctor::where('status', 'active')->count(),
                'appointments' => Appointment::whereNotIn('status', ['cancelled'])->count(),
                'revenue' => round($totalRevenue, 2),
            ],
            'recentActivity' => SystemLog::latest()->limit(8)->get()->map(fn ($l) => [
                'id' => $l->id,
                'level' => $l->level,
                'action' => $l->action,
                'actor' => $l->actor,
                'time' => $l->created_at->format('Y-m-d H:i:s'),
            ]),
            'revenueChart' => $revenueChart,
        ]);
    }

    public function users(Request $request): JsonResponse
    {
        $role = $request->get('role');
        $status = $request->get('status');
        $data = [];

        if (!$role || $role === 'patient') {
            $pq = Patient::query();
            if ($status) {
                $pq->where('status', $status);
            }
            foreach ($pq->orderBy('name')->get() as $p) {
                $data[] = [
                    'id' => $p->id,
                    'accountType' => 'patient',
                    'name' => $p->name,
                    'email' => $p->email,
                    'role' => 'patient',
                    'joined' => $p->created_at->format('j M Y'),
                    'status' => $p->status,
                    'appointments' => Appointment::where('patient_id', $p->id)->count(),
                    'avatar' => $p->initials(),
                ];
            }
        }

        if (!$role || $role === 'doctor') {
            $dq = Doctor::query();
            if ($status) {
                $dq->where('status', $status);
            }
            foreach ($dq->orderBy('name')->get() as $d) {
                $data[] = [
                    'id' => $d->id,
                    'accountType' => 'doctor',
                    'name' => $d->name,
                    'email' => $d->email,
                    'role' => 'doctor',
                    'joined' => $d->created_at->format('j M Y'),
                    'status' => $d->status,
                    'appointments' => Appointment::where('doctor_id', $d->id)->count(),
                    'avatar' => strtoupper(substr($d->name, 0, 2)),
                ];
            }
        }

        if (!$role || $role === 'admin') {
            foreach (Admin::orderBy('name')->get() as $a) {
                $data[] = [
                    'id' => $a->id,
                    'accountType' => 'admin',
                    'name' => $a->name,
                    'email' => $a->email,
                    'role' => 'admin',
                    'joined' => $a->created_at->format('j M Y'),
                    'status' => $a->status,
                    'appointments' => 0,
                    'avatar' => strtoupper(substr($a->name, 0, 2)),
                ];
            }
        }

        return response()->json(['data' => $data]);
    }

    public function updateUser(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'account_type' => 'required|in:patient,doctor,admin',
            'status' => 'required|in:active,suspended,pending',
        ]);

        $entity = match ($data['account_type']) {
            'patient' => Patient::findOrFail($id),
            'doctor' => Doctor::findOrFail($id),
            'admin' => Admin::findOrFail($id),
        };

        $entity->update(['status' => $data['status']]);
        $admin = $this->account($request);
        SystemLog::create([
            'level' => 'info',
            'action' => ucfirst($data['account_type']) . " {$entity->name} status changed to {$data['status']}",
            'actor' => $admin->entity->name,
            'ip' => $request->ip(),
        ]);

        return response()->json(['message' => 'Updated']);
    }

    public function deleteUser(Request $request, int $id): JsonResponse
    {
        $accountType = $request->query('account_type') ?? $request->input('account_type');
        if (!in_array($accountType, ['patient', 'doctor'], true)) {
            return response()->json(['message' => 'account_type required (patient or doctor)'], 422);
        }

        match ($accountType) {
            'patient' => Patient::findOrFail($id)->delete(),
            'doctor' => Doctor::findOrFail($id)->delete(),
        };

        return response()->json(['message' => 'Deleted']);
    }

    public function approvals(): JsonResponse
    {
        $patients = Patient::where('status', 'pending')->get()->map(fn ($p) => [
            'id' => $p->id,
            'type' => 'patient',
            'name' => $p->name,
            'email' => $p->email,
            'ahpra' => null,
            'specialty' => 'Patient registration',
            'documents' => [],
            'submitted' => $p->created_at->format('j M Y'),
        ]);

        $doctors = DoctorApplication::where('status', 'pending')
            ->with('actions')
            ->get()
            ->map(fn ($a) => $this->formatDoctorApplicationRow($a, includeHistory: false));

        return response()->json(['data' => $patients->concat($doctors)->values()]);
    }

    public function applicationHistory(Request $request): JsonResponse
    {
        $status = $request->get('status');
        $query = DoctorApplication::query()->with('actions')->orderByDesc('updated_at');

        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        return response()->json([
            'data' => $query->get()->map(fn ($a) => $this->formatDoctorApplicationRow($a, includeHistory: true)),
        ]);
    }

    public function showApplication(int $id): JsonResponse
    {
        $app = DoctorApplication::with('actions')->findOrFail($id);

        return response()->json($this->formatDoctorApplicationRow($app, includeHistory: true));
    }

    private function formatDoctorApplicationRow(DoctorApplication $a, bool $includeHistory): array
    {
        $docs = [];
        if ($a->resume_path) {
            $docs[] = [
                'name' => 'Resume',
                'url' => "/admin/applications/{$a->id}/documents/resume",
            ];
        }
        foreach ($a->documents ?? [] as $i => $doc) {
            $docs[] = [
                'name' => $doc['name'] ?? 'Document ' . ($i + 1),
                'url' => "/admin/applications/{$a->id}/documents/{$i}",
            ];
        }

        $row = [
            'id' => $a->id,
            'type' => 'doctor',
            'name' => $a->name,
            'email' => $a->email,
            'phone' => $a->phone,
            'ahpra' => $a->ahpra,
            'specialty' => $a->specialty,
            'gender' => $a->female ? 'female' : 'male',
            'female' => (bool) $a->female,
            'status' => $a->status === 'more_info' ? 'rejected' : $a->status,
            'coverLetter' => $a->cover_letter,
            'adminNotes' => $a->admin_notes,
            'approvedDoctorId' => $a->approved_doctor_id,
            'documents' => $docs,
            'submitted' => $a->created_at->format('j M Y, g:i A'),
            'updated' => $a->updated_at->format('j M Y, g:i A'),
        ];

        if ($includeHistory) {
            $row['history'] = $a->actions->map(fn (DoctorApplicationAction $action) => [
                'id' => $action->id,
                'action' => $action->action,
                'fromStatus' => $action->from_status,
                'toStatus' => $action->to_status,
                'actorType' => $action->actor_type,
                'actorName' => $action->actor_name,
                'notes' => $action->notes,
                'at' => $action->created_at->timezone(config('app.timezone'))->format('j M Y, g:i A'),
            ])->values();
        }

        return $row;
    }

    public function showDoctor(int $id): JsonResponse
    {
        $doctor = Doctor::findOrFail($id);

        return response()->json([
            'id' => $doctor->id,
            'name' => $doctor->name,
            'email' => $doctor->email,
            'phone' => $doctor->phone,
            'ahpra' => $doctor->ahpra,
            'specialty' => $doctor->specialty,
            'clinic_name' => $doctor->clinic_name,
            'clinic_address' => $doctor->clinic_address,
            'suburb' => $doctor->suburb,
            'bio' => $doctor->bio,
            'qualifications' => $doctor->qualifications,
            'bulk_billing' => $doctor->bulk_billing,
            'consultation_fee' => $doctor->consultation_fee,
            'telehealth_available' => $doctor->telehealth_available,
            'female' => (bool) $doctor->female,
            'gender' => $doctor->female ? 'female' : 'male',
            'status' => $doctor->status,
            'joined' => $doctor->created_at->format('j M Y'),
            'appointments' => Appointment::where('doctor_id', $doctor->id)->count(),
        ]);
    }

    public function applicationDocument(Request $request, int $id, string $kind): StreamedResponse|JsonResponse
    {
        $app = DoctorApplication::findOrFail($id);
        $relative = null;
        $downloadName = 'document';

        if ($kind === 'resume') {
            $relative = $this->applicationStoragePath($app->resume_path);
            $downloadName = 'resume';
        } elseif (ctype_digit($kind)) {
            $index = (int) $kind;
            $docs = $app->documents ?? [];
            $entry = $docs[$index] ?? null;
            $relative = $this->applicationStoragePath(is_array($entry) ? ($entry['path'] ?? null) : null);
            $downloadName = is_array($entry) ? ($entry['name'] ?? "document-{$index}") : "document-{$index}";
        }

        if (!$relative || !Storage::disk('public')->exists($relative)) {
            return response()->json(['message' => 'File not found'], 404);
        }

        return Storage::disk('public')->response($relative, $downloadName);
    }

    private function applicationStoragePath(?string $stored): ?string
    {
        if (!$stored) {
            return null;
        }
        if (str_contains($stored, '/storage/')) {
            return ltrim(Str::after($stored, '/storage/'), '/');
        }
        if (str_starts_with($stored, 'http://') || str_starts_with($stored, 'https://')) {
            $path = parse_url($stored, PHP_URL_PATH);

            return $path ? ltrim(Str::after($path, '/storage/'), '/') : null;
        }

        return ltrim($stored, '/');
    }

    public function approvePatient(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['status' => 'required|in:active,suspended,rejected']);
        $patient = Patient::findOrFail($id);
        $patient->update(['status' => $data['status'] === 'rejected' ? 'suspended' : $data['status']]);

        return response()->json(['message' => 'Patient updated']);
    }

    public function updateApproval(Request $request, int $id): JsonResponse
    {
        $app = DoctorApplication::findOrFail($id);
        $data = $request->validate([
            'status' => 'required|in:approved,rejected',
            'notes' => 'nullable|string|max:2000',
        ]);

        $admin = $this->account($request);
        $fromStatus = $app->status;
        $notes = $data['notes'] ?? null;
        $action = $data['status'];

        if ($data['status'] === 'approved') {
            $doctor = Doctor::create([
                'name' => $app->name,
                'email' => $app->email,
                'password' => $app->password,
                'phone' => $app->phone,
                'ahpra' => $app->ahpra,
                'specialty' => $app->specialty,
                'female' => (bool) $app->female,
                'status' => 'active',
            ]);
            $app->update([
                'status' => 'approved',
                'approved_doctor_id' => $doctor->id,
                'admin_notes' => $notes ?? $app->admin_notes,
            ]);
            $this->chat->welcomeDoctor($doctor);
        } else {
            $app->update([
                'status' => 'rejected',
                'admin_notes' => $notes ?? $app->admin_notes,
            ]);
        }

        DoctorApplicationAudit::record($app, $action, [
            'from_status' => $fromStatus,
            'to_status' => $data['status'],
            'actor_type' => 'admin',
            'actor_id' => $admin->entity->id,
            'actor_name' => $admin->entity->name,
            'notes' => $notes,
            'ip' => $request->ip(),
        ]);

        return response()->json(['message' => 'Updated']);
    }

    public function logs(Request $request): JsonResponse
    {
        $query = SystemLog::query();
        if ($request->filled('level') && $request->level !== 'all') {
            $query->where('level', $request->level);
        }

        $logs = $query->latest()->limit(200)->get();

        return response()->json([
            'data' => $logs->map(fn ($l) => [
                'id' => $l->id,
                'level' => $l->level,
                'action' => $l->action,
                'actor' => $l->actor,
                'ip' => $l->ip ?? '—',
                'details' => $l->details ?? '',
                'created_at' => $l->created_at->format('Y-m-d H:i:s'),
            ]),
            'counts' => [
                'info' => SystemLog::where('level', 'info')->count(),
                'success' => SystemLog::where('level', 'success')->count(),
                'warning' => SystemLog::where('level', 'warning')->count(),
                'error' => SystemLog::where('level', 'error')->count(),
            ],
        ]);
    }

    public function analytics(Request $request): JsonResponse
    {
        $range = $request->get('range', '3m');
        if (!in_array($range, ['7w', '3m', '12m'], true)) {
            $range = '3m';
        }

        $since = match ($range) {
            '7w' => now()->subWeeks(7)->startOfDay(),
            '12m' => now()->subMonths(12)->startOfDay(),
            default => now()->subMonths(3)->startOfDay(),
        };

        $appointments = Appointment::where('date', '>=', $since->toDateString())
            ->orderBy('date')
            ->get();

        $bookingsTrend = match ($range) {
            '7w' => $appointments
                ->groupBy(fn (Appointment $a) => $a->date->copy()->startOfWeek()->format('Y-m-d'))
                ->sortKeys()
                ->map(fn ($group, $weekStart) => [
                    'label' => \Carbon\Carbon::parse($weekStart)->format('d M'),
                    'bookings' => $group->count(),
                    'inPerson' => $group->where('type', 'in-person')->count(),
                    'telehealth' => $group->where('type', 'telehealth')->count(),
                ])
                ->values(),
            default => $appointments
                ->groupBy(fn (Appointment $a) => $a->date->format('Y-m'))
                ->sortKeys()
                ->map(fn ($group, $ym) => [
                    'label' => \Carbon\Carbon::createFromFormat('Y-m', $ym)->format('M Y'),
                    'bookings' => $group->count(),
                    'inPerson' => $group->where('type', 'in-person')->count(),
                    'telehealth' => $group->where('type', 'telehealth')->count(),
                ])
                ->values(),
        };

        $dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        $byDayGrouped = $appointments
            ->groupBy(fn (Appointment $a) => $a->date->format('l'))
            ->map(fn ($group, $day) => ['day' => $day, 'appts' => $group->count()]);
        $byDay = collect($dayOrder)
            ->map(fn ($day) => $byDayGrouped->get($day, ['day' => $day, 'appts' => 0]))
            ->values();

        $byType = $appointments
            ->groupBy('type')
            ->map(fn ($group, $type) => [
                'name' => match ($type) {
                    'in-person' => 'In-Person',
                    'telehealth' => 'Telehealth',
                    default => 'Phone',
                },
                'value' => $group->count(),
            ])
            ->values();

        $invoices = Invoice::with('appointment')->get();
        $topDoctors = Doctor::withCount(['appointments' => fn ($q) => $q->where('date', '>=', $since->toDateString())])
            ->orderByDesc('appointments_count')
            ->limit(5)
            ->get()
            ->map(function ($d) use ($invoices) {
                $docInvoices = $invoices->filter(
                    fn (Invoice $i) => (int) $i->appointment?->doctor_id === (int) $d->id
                );
                $revenue = $docInvoices
                    ->where('status', 'paid')
                    ->sum(fn (Invoice $i) => $this->effectiveInvoiceAmount($i));

                return [
                    'name' => $d->name,
                    'appointments' => $d->appointments_count,
                    'rating' => (float) $d->avg_rating,
                    'revenue' => '$' . number_format($revenue, 0),
                    'satisfaction' => round($d->avg_rating * 20) . '%',
                ];
            });

        $telehealthCount = $appointments->where('type', 'telehealth')->count();
        $telehealthPct = $appointments->count() > 0
            ? round(($telehealthCount / $appointments->count()) * 100)
            : 0;

        $avgRating = (float) Doctor::where('status', 'active')->avg('avg_rating');

        return response()->json([
            'range' => $range,
            'bookingsTrend' => $bookingsTrend,
            'byDayOfWeek' => $byDay,
            'consultationTypes' => $byType,
            'topDoctors' => $topDoctors,
            'stats' => [
                'totalBookings' => $appointments->count(),
                'newPatients' => Patient::where('created_at', '>=', $since)->count(),
                'telehealthRate' => $telehealthPct,
                'avgRating' => round($avgRating, 2),
            ],
        ]);
    }

    public function revenue(): JsonResponse
    {
        $invoices = Invoice::with(['patient', 'appointment.doctor'])
            ->orderByDesc('issued_at')
            ->get();

        $paidTotal = $invoices->where('status', 'paid')
            ->sum(fn (Invoice $i) => $this->effectiveInvoiceAmount($i));
        $pendingTotal = $invoices->where('status', 'pending')
            ->sum(fn (Invoice $i) => $this->effectiveInvoiceAmount($i));
        $privateTotal = $invoices->where('type', 'private')
            ->sum(fn (Invoice $i) => $this->effectiveInvoiceAmount($i));
        $bulkTotal = $invoices->where('type', 'bulk')
            ->sum(fn (Invoice $i) => $this->effectiveInvoiceAmount($i));

        $monthly = $invoices
            ->where('issued_at', '>=', now()->subMonths(6))
            ->groupBy(fn (Invoice $i) => $i->issued_at->format('Y-m'))
            ->sortKeys()
            ->map(fn ($group) => [
                'month' => $group->first()->issued_at->format('M'),
                'private' => round($group->where('type', 'private')->sum(fn (Invoice $i) => $this->effectiveInvoiceAmount($i)), 2),
                'bulk' => round($group->where('type', 'bulk')->sum(fn (Invoice $i) => $this->effectiveInvoiceAmount($i)), 2),
            ])
            ->values();

        $byDoctor = Doctor::orderBy('name')->get()->map(function ($d) use ($invoices) {
            $docInvoices = $invoices->filter(
                fn (Invoice $i) => (int) $i->appointment?->doctor_id === (int) $d->id
            );
            $paid = $docInvoices->where('status', 'paid');
            $pending = $docInvoices->where('status', 'pending');
            $revenueSum = $paid->sum(fn (Invoice $i) => $this->effectiveInvoiceAmount($i));
            $privateCount = $docInvoices->where('type', 'private')->count();
            $bulkCount = $docInvoices->where('type', 'bulk')->count();
            $apptCount = $docInvoices->count();

            return [
                'doctor' => $d->name,
                'appointments' => $apptCount,
                'private' => $privateCount,
                'bulkBilling' => $bulkCount,
                'revenue' => '$' . number_format($revenueSum, 2),
                'pending' => '$' . number_format(
                    $pending->sum(fn (Invoice $i) => $this->effectiveInvoiceAmount($i)),
                    2
                ),
                'avg' => $apptCount > 0
                    ? '$' . number_format($revenueSum / max(1, $paid->count()), 2)
                    : '—',
                'change' => '—',
            ];
        })->filter(fn ($row) => $row['appointments'] > 0)->values();

        return response()->json([
            'cards' => [
                'total' => round($paidTotal + $pendingTotal, 2),
                'paid' => round($paidTotal, 2),
                'pending' => round($pendingTotal, 2),
                'private' => round($privateTotal, 2),
                'bulk' => round($bulkTotal, 2),
                'bulkCount' => $invoices->where('type', 'bulk')->count(),
            ],
            'monthly' => $monthly,
            'byDoctor' => $byDoctor,
            'invoices' => $invoices->map(fn ($i) => $this->formatInvoice($i)),
        ]);
    }

    public function navBadges(Request $request): JsonResponse
    {
        $admin = $this->account($request)->entity;

        return response()->json(['badges' => $this->computeNavBadges($admin)]);
    }

    public function acknowledgeNavBadge(Request $request): JsonResponse
    {
        $data = $request->validate([
            'section' => 'required|in:users,approvals,appointments,revenue,logs',
        ]);

        $admin = $this->account($request)->entity;
        $seen = $admin->nav_badges_seen ?? [];
        $seen[$data['section']] = $this->navSectionTotal($data['section']);
        $admin->update(['nav_badges_seen' => $seen]);

        return response()->json([
            'message' => 'ok',
            'badges' => $this->computeNavBadges($admin->fresh()),
        ]);
    }

    private function pendingUsersCount(): int
    {
        return Patient::where('status', 'pending')->count();
    }

    private function pendingApprovalsCount(): int
    {
        return $this->pendingUsersCount()
            + DoctorApplication::where('status', 'pending')->count();
    }

    private function upcomingAppointmentsCount(): int
    {
        return Appointment::where('date', '>=', now()->toDateString())
            ->whereNotIn('status', ['cancelled', 'completed'])
            ->count();
    }

    private function pendingRevenueCount(): int
    {
        return Invoice::where('status', 'pending')->count();
    }

    private function recentLogsCount(): int
    {
        return SystemLog::whereIn('level', ['warning', 'error'])
            ->where('created_at', '>=', now()->subDay())
            ->count();
    }

    private function navSectionTotal(string $section): int
    {
        return match ($section) {
            'users' => $this->pendingUsersCount(),
            'approvals' => $this->pendingApprovalsCount(),
            'appointments' => $this->upcomingAppointmentsCount(),
            'revenue' => $this->pendingRevenueCount(),
            'logs' => $this->recentLogsCount(),
            default => 0,
        };
    }

    private function navBadgeDelta(?array $seen, string $section): int
    {
        $current = $this->navSectionTotal($section);
        $baseline = $seen[$section] ?? null;

        if ($baseline === null) {
            return $current;
        }

        if (is_string($baseline) && preg_match('/\d{4}-\d{2}-\d{2}/', $baseline)) {
            return $current;
        }

        return max(0, $current - (int) $baseline);
    }

    /**
     * @return array{users: int, approvals: int, appointments: int, revenue: int, logs: int}
     */
    private function computeNavBadges(Admin $admin): array
    {
        $seen = $admin->nav_badges_seen ?? [];

        return [
            'users' => $this->navBadgeDelta($seen, 'users'),
            'approvals' => $this->navBadgeDelta($seen, 'approvals'),
            'appointments' => $this->navBadgeDelta($seen, 'appointments'),
            'revenue' => $this->navBadgeDelta($seen, 'revenue'),
            'logs' => $this->navBadgeDelta($seen, 'logs'),
        ];
    }

    public function markInvoicePaid(Request $request, int $id): JsonResponse
    {
        $invoice = Invoice::findOrFail($id);
        if ($invoice->status === 'paid') {
            return response()->json(['message' => 'Already paid']);
        }

        $invoice->update(['status' => 'paid']);
        $admin = $this->account($request);

        SystemLog::create([
            'level' => 'success',
            'action' => "Invoice {$invoice->invoice_number} marked paid ($" . number_format($this->effectiveInvoiceAmount($invoice), 2) . ')',
            'actor' => $admin->entity->name,
            'ip' => $request->ip(),
            'details' => 'Patient: ' . ($invoice->patient?->name ?? 'Unknown'),
        ]);

        return response()->json([
            'message' => 'Invoice marked as paid',
            'invoice' => $this->formatInvoice($invoice->fresh(['patient', 'appointment.doctor'])),
        ]);
    }
}
