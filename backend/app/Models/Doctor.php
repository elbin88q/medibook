<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;

class Doctor extends Authenticatable
{
    protected $fillable = [
        'name', 'email', 'password', 'phone', 'ahpra', 'specialty', 'clinic_name',
        'clinic_address', 'suburb', 'bio', 'qualifications', 'bulk_billing', 'consultation_fee',
        'telehealth_available', 'female', 'avg_rating', 'total_reviews', 'image',
        'languages', 'specializations', 'fees', 'default_hours', 'status', 'nav_badges_seen',
    ];

    protected $hidden = ['password'];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'bulk_billing' => 'boolean',
            'consultation_fee' => 'decimal:2',
            'telehealth_available' => 'boolean',
            'female' => 'boolean',
            'languages' => 'array',
            'specializations' => 'array',
            'fees' => 'array',
            'default_hours' => 'array',
            'nav_badges_seen' => 'array',
        ];
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    public function scheduleSlots(): HasMany
    {
        return $this->hasMany(ScheduleSlot::class);
    }

    public function initials(): string
    {
        $parts = preg_split('/\s+/', trim($this->name));

        return strtoupper(substr($parts[0] ?? 'D', 0, 1) . substr($parts[1] ?? '', 0, 1));
    }
}
