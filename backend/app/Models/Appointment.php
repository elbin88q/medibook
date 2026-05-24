<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Appointment extends Model
{
    protected $fillable = [
        'reference', 'patient_id', 'doctor_id', 'date', 'time', 'type',
        'reason', 'status', 'notes', 'fee',
        'meeting_link', 'meeting_platform',
    ];

    protected static function booted(): void
    {
        static::created(function (Appointment $appt) {
            if ($appt->reference) {
                return;
            }
            $appt->updateQuietly([
                'reference' => 'MBK-' . now()->format('Y') . '-' . str_pad((string) $appt->id, 5, '0', STR_PAD_LEFT),
            ]);
        });
    }

    protected function casts(): array
    {
        return ['date' => 'date', 'fee' => 'decimal:2'];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(Doctor::class);
    }
}
