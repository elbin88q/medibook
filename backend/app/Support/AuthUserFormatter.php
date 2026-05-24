<?php

namespace App\Support;

use App\Models\MedibookAccount;

class AuthUserFormatter
{
    public static function fromAccount(MedibookAccount $account): array
    {
        $entity = $account->entity;

        $payload = [
            'id' => $entity->id,
            'name' => $entity->name,
            'email' => $entity->email,
            'role' => $account->role,
            'phone' => $entity->phone ?? null,
            'status' => $entity->status,
            'initials' => $account->initials(),
            'profile' => null,
            'doctor' => null,
        ];

        if ($account->isPatient()) {
            $payload['profile'] = [
                'age' => $entity->age,
                'gender' => $entity->gender,
                'date_of_birth' => $entity->date_of_birth?->format('Y-m-d'),
                'address' => $entity->address,
                'medicare_number' => $entity->medicare_number,
                'emergency_contact_name' => $entity->emergency_contact_name,
                'emergency_contact_phone' => $entity->emergency_contact_phone,
                'blood_type' => $entity->blood_type,
                'allergies' => $entity->allergies,
                'conditions' => $entity->conditions,
                'notification_prefs' => $entity->notification_prefs,
            ];
        }

        if ($account->isDoctor()) {
            $payload['doctor'] = [
                'id' => $entity->id,
                'name' => $entity->name,
                'email' => $entity->email,
                'phone' => $entity->phone,
                'ahpra' => $entity->ahpra,
                'specialty' => $entity->specialty,
                'clinic_name' => $entity->clinic_name,
                'clinic_address' => $entity->clinic_address,
                'suburb' => $entity->suburb,
                'bio' => $entity->bio,
                'qualifications' => $entity->qualifications,
                'languages' => $entity->languages ?? [],
                'specializations' => $entity->specializations ?? [],
                'bulk_billing' => (bool) $entity->bulk_billing,
                'telehealth_available' => (bool) $entity->telehealth_available,
                'female' => (bool) $entity->female,
                'gender' => $entity->female ? 'female' : 'male',
                'consultation_fee' => $entity->consultation_fee,
                'default_hours' => $entity->default_hours ?? [],
            ];
        }

        return $payload;
    }
}
