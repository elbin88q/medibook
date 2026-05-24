<?php

namespace App\Services;

use App\Models\MedibookAccount;
use App\Models\RefreshToken;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Illuminate\Support\Str;

class JwtService
{
    public function issueAccessToken(MedibookAccount $account): string
    {
        $payload = [
            'sub' => $account->entity->id,
            'role' => $account->role,
            'email' => $account->entity->email,
            'iat' => time(),
            'exp' => time() + (int) config('medibook.jwt_ttl', 3600),
        ];

        return JWT::encode($payload, config('medibook.jwt_secret'), 'HS256');
    }

    public function decode(string $token): object
    {
        return JWT::decode($token, new Key(config('medibook.jwt_secret'), 'HS256'));
    }

    public function createRefreshToken(MedibookAccount $account): string
    {
        $plain = Str::random(64);
        RefreshToken::create([
            'account_type' => $account->role,
            'account_id' => $account->entity->id,
            'token' => hash('sha256', $plain),
            'expires_at' => now()->addDays((int) config('medibook.refresh_ttl_days', 7)),
        ]);

        return $plain;
    }
}
