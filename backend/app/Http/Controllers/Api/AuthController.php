<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DoctorApplication;
use App\Models\MedibookAccount;
use App\Models\Patient;
use App\Models\RefreshToken;
use App\Services\AccountResolver;
use App\Services\ChatService;
use App\Services\DoctorApplicationAudit;
use App\Services\JwtService;
use App\Support\AuthUserFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class AuthController extends Controller
{
    public function __construct(
        private JwtService $jwt,
        private ChatService $chat,
    ) {}

    public function registerPatient(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:patients,email',
            'password' => 'required|string|min:8',
            'phone' => 'nullable|string',
        ]);

        $patient = Patient::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'phone' => $data['phone'] ?? null,
            'status' => 'pending',
        ]);

        $this->chat->welcomePatient($patient);

        return response()->json([
            'message' => 'Account created. Waiting for administrator approval before you can sign in.',
            'status' => 'pending',
        ], 201);
    }

    public function applyDoctor(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:doctor_applications,email|unique:doctors,email',
            'password' => 'required|string|min:8',
            'phone' => 'nullable|string',
            'ahpra' => 'required|string',
            'specialty' => 'required|string',
            'gender' => 'required|in:male,female',
            'cover_letter' => 'nullable|string',
            'resume' => 'required|file|mimes:pdf,doc,docx|max:10240',
            'documents' => 'nullable|array',
            'documents.*' => 'file|mimes:pdf,jpg,jpeg,png,doc,docx|max:10240',
        ]);

        $resumePath = $request->file('resume')->store('applications/resumes', 'public');
        $docPaths = [];
        if ($request->hasFile('documents')) {
            foreach ($request->file('documents') as $file) {
                $docPaths[] = [
                    'name' => $file->getClientOriginalName(),
                    'path' => $file->store('applications/docs', 'public'),
                ];
            }
        }

        $application = DoctorApplication::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'phone' => $data['phone'] ?? null,
            'ahpra' => $data['ahpra'],
            'specialty' => $data['specialty'],
            'female' => $data['gender'] === 'female',
            'resume_path' => $resumePath,
            'documents' => $docPaths,
            'cover_letter' => $data['cover_letter'] ?? null,
            'status' => 'pending',
        ]);

        DoctorApplicationAudit::record($application, 'submitted', [
            'to_status' => 'pending',
            'actor_type' => 'applicant',
            'actor_name' => $application->name,
            'ip' => $request->ip(),
        ]);

        return response()->json([
            'message' => 'Application submitted. You will receive an email when an administrator approves your account.',
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
            'role' => 'nullable|in:patient,doctor,admin',
        ]);

        $account = AccountResolver::findByEmail($data['email'], $data['role'] ?? null);
        if (!$account || !Hash::check($data['password'], $account->entity->password)) {
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        if ($account->entity->status === 'pending') {
            return response()->json([
                'message' => 'Waiting for administrator to approve your account.',
                'status' => 'pending',
            ], 403);
        }

        if ($account->entity->status === 'suspended') {
            return response()->json(['message' => 'Account suspended'], 403);
        }

        return $this->tokenResponse($account);
    }

    public function refresh(Request $request): JsonResponse
    {
        $data = $request->validate(['refresh_token' => 'required|string']);
        $hash = hash('sha256', $data['refresh_token']);
        $record = RefreshToken::where('token', $hash)
            ->where('expires_at', '>', now())
            ->first();

        if (!$record) {
            return response()->json(['message' => 'Invalid refresh token'], 401);
        }

        $account = AccountResolver::find($record->account_type, (int) $record->account_id);
        $record->delete();

        if (!$account) {
            return response()->json(['message' => 'Invalid refresh token'], 401);
        }

        return $this->tokenResponse($account);
    }

    public function me(Request $request): JsonResponse
    {
        /** @var MedibookAccount $account */
        $account = $request->attributes->get('account');

        return response()->json(AuthUserFormatter::fromAccount($account));
    }

    public function logout(Request $request): JsonResponse
    {
        $data = $request->validate(['refresh_token' => 'nullable|string']);
        if (!empty($data['refresh_token'])) {
            RefreshToken::where('token', hash('sha256', $data['refresh_token']))->delete();
        }

        return response()->json(['message' => 'Logged out']);
    }

    private function tokenResponse(MedibookAccount $account, int $status = 200): JsonResponse
    {
        return response()->json([
            'access_token' => $this->jwt->issueAccessToken($account),
            'refresh_token' => $this->jwt->createRefreshToken($account),
            'token_type' => 'Bearer',
            'expires_in' => (int) config('medibook.jwt_ttl', 3600),
            'user' => [
                'id' => $account->entity->id,
                'name' => $account->entity->name,
                'email' => $account->entity->email,
                'role' => $account->role,
                'status' => $account->entity->status,
                'initials' => $account->initials(),
            ],
        ], $status);
    }
}
