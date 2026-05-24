<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MedicalRecord;
use App\Models\MedibookAccount;
use App\Models\Patient;
use App\Services\ActivityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MedicalRecordController extends Controller
{
    private function account(Request $request): MedibookAccount
    {
        return $request->attributes->get('account');
    }

    public function index(Request $request): JsonResponse
    {
        $account = $this->account($request);
        $query = MedicalRecord::with('doctor');

        if ($account->isPatient()) {
            $query->where('patient_id', $account->entity->id);
        } elseif ($account->isDoctor()) {
            if ($request->filled('patient_id')) {
                $query->where('patient_id', $request->patient_id)
                    ->where('doctor_id', $account->entity->id);
            } else {
                $query->where('doctor_id', $account->entity->id);
            }
        } elseif (!$account->isAdmin()) {
            return response()->json(['data' => []]);
        }

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        return response()->json([
            'data' => $query->orderByDesc('date')->get()->map(fn ($r) => $this->formatRecord($r)),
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
            'type' => 'required|in:note,result,prescription,referral,test',
            'title' => 'required|string',
            'content' => 'nullable|string',
            'date' => 'nullable|date',
            'file' => 'nullable|file|max:10240',
        ]);

        $fileUrl = null;
        if ($request->hasFile('file')) {
            $path = $request->file('file')->store('records', 'public');
            $fileUrl = Storage::disk('public')->url($path);
        }

        $record = MedicalRecord::create([
            'patient_id' => $data['patient_id'],
            'doctor_id' => $account->entity->id,
            'type' => $data['type'],
            'title' => $data['title'],
            'content' => $data['content'] ?? null,
            'date' => $data['date'] ?? now()->toDateString(),
            'file_url' => $fileUrl,
        ]);

        $record->load('doctor');
        $patient = Patient::find($data['patient_id']);
        ActivityLog::record(
            $request,
            'Medical record created: ' . $data['title'],
            'Patient: ' . ($patient?->name ?? 'Unknown') . '; type: ' . $data['type']
        );

        return response()->json($this->formatRecord($record), 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $record = MedicalRecord::findOrFail($id);
        $account = $this->account($request);
        if ($account->isDoctor() && $record->doctor_id !== $account->entity->id) {
            abort(403);
        }

        $data = $request->validate([
            'title' => 'sometimes|string',
            'content' => 'nullable|string',
        ]);
        $record->update($data);
        $record->load(['doctor', 'patient']);

        if ($account->isDoctor()) {
            ActivityLog::record(
                $request,
                'Medical record updated: ' . $record->title,
                'Patient: ' . ($record->patient?->name ?? 'Unknown')
            );
        }

        return response()->json($this->formatRecord($record->fresh()));
    }

    private function formatRecord(MedicalRecord $r): array
    {
        return [
            'id' => $r->id,
            'patientId' => $r->patient_id,
            'type' => $r->type,
            'title' => $r->title,
            'content' => $r->content,
            'date' => $r->date->format('j M Y'),
            'doctor' => $r->doctor?->name,
            'fileUrl' => $r->file_url,
        ];
    }
}
