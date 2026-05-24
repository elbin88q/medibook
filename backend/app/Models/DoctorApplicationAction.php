<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DoctorApplicationAction extends Model
{
    protected $fillable = [
        'doctor_application_id',
        'action',
        'from_status',
        'to_status',
        'actor_type',
        'actor_id',
        'actor_name',
        'notes',
        'ip',
    ];

    public function application(): BelongsTo
    {
        return $this->belongsTo(DoctorApplication::class, 'doctor_application_id');
    }
}
