<?php

namespace App\Services;

use App\Models\Admin;
use App\Models\Doctor;
use App\Models\MedibookAccount;
use App\Models\Patient;

class AccountResolver
{
    public static function find(string $role, int $id): ?MedibookAccount
    {
        $entity = match ($role) {
            'admin' => Admin::find($id),
            'patient' => Patient::find($id),
            'doctor' => Doctor::find($id),
            default => null,
        };

        return $entity ? new MedibookAccount($entity, $role) : null;
    }

    public static function findByEmail(string $email, ?string $roleHint = null): ?MedibookAccount
    {
        if (!$roleHint || $roleHint === 'admin') {
            $admin = Admin::where('email', $email)->first();
            if ($admin) {
                return new MedibookAccount($admin, 'admin');
            }
        }
        if (!$roleHint || $roleHint === 'patient') {
            $patient = Patient::where('email', $email)->first();
            if ($patient) {
                return new MedibookAccount($patient, 'patient');
            }
        }
        if (!$roleHint || $roleHint === 'doctor') {
            $doctor = Doctor::where('email', $email)->first();
            if ($doctor) {
                return new MedibookAccount($doctor, 'doctor');
            }
        }

        return null;
    }
}
