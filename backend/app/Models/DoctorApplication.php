<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DoctorApplication extends Model
{
    protected $fillable = [
        'name', 'email', 'password', 'phone', 'ahpra', 'specialty', 'female',
        'resume_path', 'documents', 'cover_letter', 'status', 'admin_notes',
        'approved_doctor_id',
    ];

    protected $hidden = ['password'];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'documents' => 'array',
            'female' => 'boolean',
        ];
    }

    public function approvedDoctor(): BelongsTo
    {
        return $this->belongsTo(Doctor::class, 'approved_doctor_id');
    }

    public function actions(): HasMany
    {
        return $this->hasMany(DoctorApplicationAction::class)->orderBy('created_at');
    }
}
