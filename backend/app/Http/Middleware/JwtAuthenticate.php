<?php

namespace App\Http\Middleware;

use App\Services\AccountResolver;
use App\Services\JwtService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class JwtAuthenticate
{
    public function __construct(private JwtService $jwt) {}

    public function handle(Request $request, Closure $next, ?string $role = null): Response
    {
        $header = $request->bearerToken();
        if (!$header) {
            return response()->json(['message' => 'Unauthenticated'], 401);
        }

        try {
            $payload = $this->jwt->decode($header);
            $account = AccountResolver::find($payload->role, (int) $payload->sub);
            if (!$account || $account->entity->status === 'suspended') {
                return response()->json(['message' => 'Unauthenticated'], 401);
            }
            if ($role && $account->role !== $role) {
                return response()->json(['message' => 'Forbidden'], 403);
            }
            $request->attributes->set('account', $account);
            $request->setUserResolver(fn () => $account);
        } catch (\Throwable) {
            return response()->json(['message' => 'Invalid token'], 401);
        }

        return $next($request);
    }
}
