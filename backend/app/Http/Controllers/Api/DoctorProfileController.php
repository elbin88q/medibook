<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MedibookAccount;
use App\Services\DoctorAvailabilityService;
use App\Services\ActivityLog;
use App\Support\AuthUserFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DoctorProfileController extends Controller
{
    public function __construct(private DoctorAvailabilityService $availability) {}

    public function update(Request $request): JsonResponse
    {
        $account = $request->attributes->get('account');
        if (!$account instanceof MedibookAccount || !$account->isDoctor()) {
            return response()->json(['message' => 'Doctor profile not found'], 404);
        }

        $doctor = $account->entity;
        $data = $request->validate([
            'name' => 'sometimes|string|max:255',
            'phone' => 'nullable|string|max:32',
            'password' => 'nullable|string|min:8',
            'specialty' => 'sometimes|string|max:255',
            'clinic_name' => 'sometimes|string|max:255',
            'clinic_address' => 'nullable|string|max:500',
            'suburb' => 'nullable|string|max:120',
            'bio' => 'nullable|string|max:5000',
            'ahpra' => 'nullable|string|max:64',
            'qualifications' => 'nullable|string|max:500',
            'languages' => 'nullable|array',
            'languages.*' => 'string|max:64',
            'specializations' => 'nullable|array',
            'specializations.*' => 'string|max:120',
            'consultation_fee' => 'nullable|numeric|min:0|max:9999',
            'bulk_billing' => 'sometimes|boolean',
            'telehealth_available' => 'sometimes|boolean',
            'default_hours' => 'sometimes|array',
        ]);

        unset($data['female'], $data['gender']);

        if (!$request->filled('password')) {
            unset($data['password']);
        }

        $doctor->update($data);

        $fresh = $doctor->fresh();

        if (array_key_exists('default_hours', $data)) {
            $this->availability->purgeWeekendSlots($fresh);
            $this->availability->syncFromDefaultHours($fresh);
            $fresh = $fresh->fresh();
        }

        ActivityLog::record($request, 'Doctor profile updated');

        return response()->json([
            'message' => 'Profile updated',
            'user' => AuthUserFormatter::fromAccount(new MedibookAccount($fresh, 'doctor')),
        ]);
    }
}
