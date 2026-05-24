<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;

class Patient extends Authenticatable
{
    protected $fillable = [
        'name', 'email', 'password', 'phone', 'age', 'gender', 'date_of_birth',
        'address', 'medicare_number', 'emergency_contact_name', 'emergency_contact_phone',
        'blood_type', 'allergies', 'conditions', 'notification_prefs', 'status',
    ];

    protected $hidden = ['password'];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'date_of_birth' => 'date',
            'allergies' => 'array',
            'conditions' => 'array',
            'notification_prefs' => 'array',
        ];
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    public function initials(): string
    {
        $parts = preg_split('/\s+/', trim($this->name));

        return strtoupper(substr($parts[0] ?? 'P', 0, 1) . substr($parts[1] ?? '', 0, 1));
    }
}
