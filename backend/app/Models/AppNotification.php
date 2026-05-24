<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AppNotification extends Model
{
    protected $table = 'notifications';

    protected $fillable = [
        'account_type', 'account_id', 'type', 'title', 'message', 'priority', 'read',
    ];

    protected function casts(): array
    {
        return ['read' => 'boolean'];
    }
}
