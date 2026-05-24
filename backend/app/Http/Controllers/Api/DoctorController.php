<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Doctor;
use App\Models\ScheduleSlot;
use App\Services\DoctorAvailabilityService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DoctorController extends Controller
{
    public function __construct(private DoctorAvailabilityService $availability) {}

    public function index(Request $request): JsonResponse
    {
        $query = Doctor::query()->where('status', 'active');

        if ($request->filled('q')) {
            $q = '%' . $request->q . '%';
            $query->where(function ($b) use ($q) {
                $b->where('specialty', 'like', $q)
                    ->orWhere('suburb', 'like', $q)
                    ->orWhere('clinic_name', 'like', $q)
                    ->orWhere('name', 'like', $q);
            });
        }
        if ($request->boolean('bulk_billing')) {
            $query->where('bulk_billing', true);
        }
        if ($request->boolean('telehealth')) {
            $query->where('telehealth_available', true);
        }
        if ($request->filled('gender')) {
            $gender = strtolower((string) $request->gender);
            if ($gender === 'female') {
                $query->where('female', true);
            } elseif ($gender === 'male') {
                $query->where('female', false);
            }
        } elseif ($request->boolean('female')) {
            $query->where('female', true);
        }
        if ($request->boolean('available_today')) {
            $today = now()->toDateString();
            $query->whereHas('scheduleSlots', fn ($s) => $s
                ->where('date', $today)
                ->where('type', 'available'));
        }

        $sort = $request->get('sort', 'rating');
        $query = match ($sort) {
            'name' => $query->orderBy('name'),
            'available' => $query->orderByDesc('telehealth_available'),
            default => $query->orderByDesc('avg_rating'),
        };

        $perPage = min((int) $request->get('per_page', 12), 50);
        $paginated = $query->paginate($perPage);

        return response()->json([
            'data' => $paginated->getCollection()->map(fn ($d) => $this->listDoctor($d)),
            'meta' => [
                'current_page' => $paginated->currentPage(),
                'last_page' => $paginated->lastPage(),
                'per_page' => $paginated->perPage(),
                'total' => $paginated->total(),
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $doctor = Doctor::findOrFail($id);
        $availableTimes = $this->availability->buildAvailableTimesMap($doctor);

        return response()->json([
            'id' => $doctor->id,
            'name' => $doctor->name,
            'specialty' => $doctor->specialty,
            'qualifications' => $doctor->qualifications,
            'ahpra' => $doctor->ahpra,
            'rating' => (float) $doctor->avg_rating,
            'reviews' => $doctor->total_reviews,
            'location' => $doctor->clinic_name,
            'address' => $doctor->clinic_address,
            'suburb' => $doctor->suburb,
            'about' => $doctor->bio,
            'specializations' => $doctor->specializations ?? [],
            'languages' => $doctor->languages ?? [],
            'fees' => $doctor->fees ?? [],
            'initials' => $doctor->initials(),
            'bulkBilling' => $doctor->bulk_billing,
            'telehealth' => $doctor->telehealth_available,
            'defaultHours' => $doctor->default_hours ?? [],
            'availableTimes' => $availableTimes,
        ]);
    }

    private function listDoctor(Doctor $d): array
    {
        $today = now()->toDateString();
        $timesMap = $this->availability->buildAvailableTimesMap($d, 21);
        $hasToday = !empty($timesMap[$today]);

        $nextLabel = 'Contact clinic';
        foreach ($timesMap as $date => $times) {
            if ($date >= $today && count($times) > 0) {
                $nextLabel = ($date === $today ? 'Today ' : 'Next ') . $times[0];
                break;
            }
        }

        return [
            'id' => $d->id,
            'name' => $d->name,
            'specialty' => $d->specialty,
            'rating' => (float) $d->avg_rating,
            'reviews' => $d->total_reviews,
            'location' => ($d->suburb ? $d->suburb . ', Sydney' : $d->clinic_address) ?? 'Sydney',
            'bulkBilling' => $d->bulk_billing,
            'telehealth' => $d->telehealth_available,
            'female' => $d->female,
            'availableToday' => $hasToday,
            'initials' => $d->initials(),
            'languages' => $d->languages ?? [],
            'nextAvailable' => $nextLabel,
            'fee' => $d->bulk_billing ? 'Bulk Billing' : '$' . number_format((float) $d->consultation_fee, 2),
            'consultationFee' => (float) $d->consultation_fee,
            'consultTypes' => array_filter(['In-Person', $d->telehealth_available ? 'Telehealth' : null]),
        ];
    }
}
