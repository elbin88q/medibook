<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\MedibookAccount;
use App\Services\InvoicePdfService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
class InvoiceController extends Controller
{
    public function __construct(private InvoicePdfService $pdf) {}

    public function index(Request $request): JsonResponse
    {
        $account = $request->attributes->get('account');
        if (!$account instanceof MedibookAccount || !$account->isPatient()) {
            return response()->json(['data' => []]);
        }

        $invoices = Invoice::with(['appointment.doctor'])
            ->where('patient_id', $account->entity->id)
            ->orderByDesc('issued_at')
            ->get();

        return response()->json([
            'data' => $invoices->map(fn ($i) => [
                'id' => $i->id,
                'invoiceNumber' => $i->invoice_number ?? ('INV-' . $i->id),
                'amount' => (float) $i->amount,
                'type' => $i->type,
                'status' => $i->status,
                'issuedAt' => $i->issued_at->format('j M Y'),
                'doctor' => $i->appointment?->doctor?->name ?? 'MediBook GP',
                'appointmentDate' => $i->appointment?->date?->format('j M Y'),
            ]),
        ]);
    }

    public function download(Request $request, int $id): Response|JsonResponse
    {
        $account = $request->attributes->get('account');
        if (!$account instanceof MedibookAccount || !$account->isPatient()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $invoice = Invoice::with(['patient', 'appointment.doctor'])
            ->where('patient_id', $account->entity->id)
            ->findOrFail($id);

        $this->pdf->ensureInvoiceNumber($invoice);
        $html = $this->pdf->buildHtml($invoice);
        $filename = ($invoice->invoice_number ?? 'invoice') . '.pdf';

        if (class_exists(\Dompdf\Dompdf::class)) {
            $dompdf = new \Dompdf\Dompdf(['isRemoteEnabled' => true]);
            $dompdf->loadHtml($html);
            $dompdf->setPaper('A4');
            $dompdf->render();

            return response($dompdf->output(), 200, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            ]);
        }

        return response($html, 200, [
            'Content-Type' => 'text/html; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="' . str_replace('.pdf', '.html', $filename) . '"',
        ]);
    }
}
