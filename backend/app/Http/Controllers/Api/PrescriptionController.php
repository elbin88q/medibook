<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Patient;
use App\Models\Prescription;
use App\Models\MedibookAccount;
use App\Services\ActivityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PrescriptionController extends Controller
{
    private function account(Request $request): MedibookAccount
    {
        return $request->attributes->get('account');
    }

    public function index(Request $request): JsonResponse
    {
        $account = $this->account($request);
        $query = Prescription::with(['patient', 'doctor']);

        if ($account->isDoctor()) {
            $query->where('doctor_id', $account->entity->id);
        } elseif ($account->isPatient()) {
            $query->where('patient_id', $account->entity->id);
        }

        return response()->json([
            'data' => $query->orderByDesc('issued_at')->get()->map(fn ($p) => [
                'id' => $p->id,
                'patient' => $p->patient->name,
                'patientId' => $p->patient_id,
                'doctor' => $p->doctor->name,
                'drug' => $p->drug,
                'dose' => $p->dose,
                'directions' => $p->directions,
                'repeats' => $p->repeats,
                'indication' => $p->indication,
                'issuedAt' => $p->issued_at->format('j M Y'),
            ]),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $account = $this->account($request);
        if (!$account->isDoctor()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $data = $request->validate([
            'patient_id' => 'required|exists:patients,id',
            'drug' => 'required|string',
            'dose' => 'required|string',
            'directions' => 'required|string',
            'repeats' => 'integer|min:0|max:5',
            'indication' => 'nullable|string',
        ]);

        $rx = Prescription::create([
            ...$data,
            'doctor_id' => $account->entity->id,
            'issued_at' => now(),
        ]);

        $patient = Patient::find($data['patient_id']);
        ActivityLog::record(
            $request,
            'Prescription issued: ' . $data['drug'],
            'Patient: ' . ($patient?->name ?? 'Unknown') . '; dose: ' . $data['dose']
        );

        return response()->json($rx, 201);
    }

    public function patients(Request $request): JsonResponse
    {
        $account = $this->account($request);
        if (!$account->isDoctor()) {
            return response()->json(['data' => []]);
        }

        $doctorId = $account->entity->id;
        $ids = Prescription::where('doctor_id', $doctorId)->pluck('patient_id')
            ->merge(Appointment::where('doctor_id', $doctorId)->pluck('patient_id'))
            ->unique();

        return response()->json([
            'data' => Patient::whereIn('id', $ids)->pluck('name'),
        ]);
    }
}
