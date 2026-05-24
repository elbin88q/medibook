<?php

namespace App\Services;

use App\Models\MedibookAccount;
use App\Models\SystemLog;
use Illuminate\Http\Request;

class ActivityLog
{
    public static function record(
        Request $request,
        string $action,
        ?string $details = null,
        string $level = 'info',
        ?string $actorOverride = null,
    ): void {
        $account = $request->attributes->get('account');
        $actor = $actorOverride;

        if ($actor === null && $account instanceof MedibookAccount) {
            $actor = $account->entity->name ?? 'User';
            if ($account->isDoctor()) {
                $actor = 'Dr. ' . $actor;
            }
        }

        SystemLog::create([
            'level' => $level,
            'action' => $action,
            'actor' => $actor ?? 'System',
            'ip' => $request->ip(),
            'details' => $details,
        ]);
    }
}
