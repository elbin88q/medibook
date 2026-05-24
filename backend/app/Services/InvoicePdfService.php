<?php

namespace App\Services;

use App\Models\Invoice;
use Illuminate\Support\Str;

class InvoicePdfService
{
    public function buildHtml(Invoice $invoice): string
    {
        $invoice->loadMissing(['patient', 'appointment.doctor']);
        $patient = $invoice->patient;
        $appointment = $invoice->appointment;
        $doctor = $appointment?->doctor;
        $company = config('medibook.company');
        $number = $invoice->invoice_number ?? ('INV-' . str_pad((string) $invoice->id, 6, '0', STR_PAD_LEFT));
        $issued = $invoice->issued_at->format('d F Y');
        $due = $invoice->issued_at->copy()->addDays(14)->format('d F Y');
        $amount = (float) $invoice->amount;
        $gst = round($amount / 11, 2);
        $subtotal = round($amount - $gst, 2);
        $isBulk = $invoice->type === 'bulk' || $amount <= 0;
        $displayAmount = $isBulk ? 'Bulk Billing (Medicare)' : '$' . number_format($amount, 2);

        $doctorLine = $doctor
            ? htmlspecialchars($doctor->name . ' — ' . ($appointment->type ?? 'Consultation'))
            : 'General practice consultation';
        $patientName = htmlspecialchars($patient->name ?? 'Patient');
        $patientEmail = htmlspecialchars($patient->email ?? '');
        $ref = $appointment ? 'APT-' . $appointment->id : 'MBK-' . $invoice->id;

        $logoSvg = '<svg width="48" height="48" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><rect width="48" height="48" rx="10" fill="#2563eb"/><path d="M24 12v24M12 24h24" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';

        return <<<HTML
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Invoice {$number}</title>
<style>
  body { font-family: DejaVu Sans, Arial, sans-serif; color: #1e293b; font-size: 12px; margin: 40px; }
  h1 { color: #2563eb; margin: 0 0 4px; font-size: 26px; }
  .muted { color: #64748b; }
  table { width: 100%; border-collapse: collapse; margin-top: 24px; }
  th, td { border: 1px solid #e2e8f0; padding: 10px; text-align: left; }
  th { background: #f1f5f9; }
  .total { font-size: 18px; font-weight: bold; color: #2563eb; }
  .bank { margin-top: 28px; padding: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; }
  .header { display: table; width: 100%; }
  .header > div { display: table-cell; vertical-align: top; }
  .right { text-align: right; }
</style>
</head>
<body>
<div class="header">
  <div>
    {$logoSvg}
    <h1>MediBook GP</h1>
    <p class="muted">Tax Invoice</p>
  </div>
  <div class="right">
    <p><strong>{$number}</strong></p>
    <p class="muted">Issued: {$issued}</p>
    <p class="muted">Due: {$due}</p>
    <p class="muted">Ref: {$ref}</p>
  </div>
</div>

<p style="margin-top:24px"><strong>Bill to:</strong><br>{$patientName}<br>{$patientEmail}</p>
<p><strong>From:</strong><br>{$company['name']}<br>ABN {$company['abn']}<br>{$company['address']}</p>

<table>
  <thead><tr><th>Description</th><th>Date</th><th style="text-align:right">Amount (AUD)</th></tr></thead>
  <tbody>
    <tr>
      <td>{$doctorLine}</td>
      <td>{$issued}</td>
      <td style="text-align:right">{$displayAmount}</td>
    </tr>
  </tbody>
</table>

<p style="margin-top:16px" class="total">Total due: {$displayAmount}</p>
HTML . (!$isBulk ? "<p class=\"muted\">Subtotal: \${$subtotal} | GST (10%): \${$gst}</p>" : '') . <<<HTML

<div class="bank">
  <strong>Payment details</strong><br>
  Bank: {$company['bank_name']}<br>
  Account name: {$company['account_name']}<br>
  BSB: {$company['bsb']} &nbsp; Account: {$company['account_number']}<br>
  Email remittance: {$company['email']} | Phone: {$company['phone']}
</div>

<p class="muted" style="margin-top:32px">Thank you for choosing MediBook GP. This invoice was generated electronically.</p>
<script>if (window.matchMedia) { window.onload = function () { setTimeout(function () { window.print(); }, 300); }; }</script>
</body>
</html>
HTML;
    }

    public function ensureInvoiceNumber(Invoice $invoice): string
    {
        if ($invoice->invoice_number) {
            return $invoice->invoice_number;
        }

        $number = 'INV-' . now()->format('Y') . '-' . str_pad((string) $invoice->id, 5, '0', STR_PAD_LEFT) . '-' . strtoupper(Str::random(4));
        $invoice->update(['invoice_number' => $number]);

        return $number;
    }
}
