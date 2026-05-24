<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TelehealthMessage extends Model
{
    protected $table = 'telehealth_messages';

    protected $fillable = [
        'conversation_id', 'sender_type', 'sender_id', 'receiver_type', 'receiver_id',
        'text', 'type', 'metadata', 'read', 'sent_at',
    ];

    protected function casts(): array
    {
        return [
            'metadata' => 'array',
            'read' => 'boolean',
            'sent_at' => 'datetime',
        ];
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }
}
