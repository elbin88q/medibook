<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PatientProfile extends Model
{
    protected $fillable = [
        'user_id', 'medicare_number', 'emergency_contact_name',
        'emergency_contact_phone', 'blood_type', 'allergies', 'conditions',
        'notification_prefs', 'privacy_prefs',
    ];

    protected function casts(): array
    {
        return [
            'allergies' => 'array',
            'conditions' => 'array',
            'notification_prefs' => 'array',
            'privacy_prefs' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
