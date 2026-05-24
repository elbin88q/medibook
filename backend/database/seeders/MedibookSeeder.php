<?php

namespace Database\Seeders;

use App\Models\Admin;
use App\Models\AppNotification;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Invoice;
use App\Models\MedicalRecord;
use App\Models\Patient;
use App\Models\Prescription;
use App\Models\ScheduleSlot;
use App\Models\SystemLog;
use App\Services\ChatService;
use Illuminate\Database\Seeder;

class MedibookSeeder extends Seeder
{
    public function run(): void
    {
        $chat = app(ChatService::class);

        Admin::create([
            'name' => 'Admin User',
            'email' => 'admin@medibook.com.au',
            'password' => 'password123',
            'status' => 'active',
        ]);

        $patient = Patient::create([
            'name' => 'Jamie Lawson',
            'email' => 'jamie.lawson@email.com',
            'password' => 'password123',
            'phone' => '0400 111 222',
            'age' => 34,
            'gender' => 'female',
            'date_of_birth' => '1991-03-15',
            'address' => '42 George St, Sydney NSW 2000',
            'medicare_number' => '2123 45678 9',
            'blood_type' => 'O+',
            'allergies' => ['Penicillin'],
            'conditions' => ['Asthma'],
            'emergency_contact_name' => 'Alex Lawson',
            'emergency_contact_phone' => '0400 999 888',
            'status' => 'active',
        ]);

        $patient2 = Patient::create([
            'name' => 'Marcus Lee',
            'email' => 'marcus.lee@email.com',
            'password' => 'password123',
            'phone' => '0412 345 678',
            'age' => 28,
            'gender' => 'male',
            'date_of_birth' => '1997-08-22',
            'address' => '15 King St, Newtown NSW 2042',
            'medicare_number' => '2987 65432 1',
            'blood_type' => 'A+',
            'allergies' => [],
            'conditions' => ['Hypertension'],
            'emergency_contact_name' => 'Sandra Lee',
            'emergency_contact_phone' => '0411 222 333',
            'status' => 'active',
        ]);

        $chat->welcomePatient($patient);
        $chat->welcomePatient($patient2);

        $doctorsData = [
            [
                'name' => 'Dr. Sarah Mitchell',
                'email' => 's.mitchell@medibook.com.au',
                'suburb' => 'Surry Hills',
                'bulk' => true,
                'female' => true,
                'rating' => 4.9,
                'reviews' => 312,
                'image' => 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=300&h=300&fit=crop&auto=format',
                'languages' => ['English'],
            ],
            [
                'name' => 'Dr. James Chen',
                'email' => 'j.chen@medibook.com.au',
                'suburb' => 'Newtown',
                'bulk' => false,
                'female' => false,
                'rating' => 4.8,
                'reviews' => 278,
                'image' => 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&h=300&fit=crop&auto=format',
                'languages' => ['English', 'Mandarin'],
            ],
            [
                'name' => 'Dr. Priya Sharma',
                'email' => 'p.sharma@medibook.com.au',
                'suburb' => 'Parramatta',
                'bulk' => true,
                'female' => true,
                'rating' => 4.7,
                'reviews' => 195,
                'image' => 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=300&h=300&fit=crop&auto=format',
                'languages' => ['English', 'Hindi'],
            ],
            [
                'name' => "Dr. Michael O'Brien",
                'email' => 'm.obrien@medibook.com.au',
                'suburb' => 'Bondi Junction',
                'bulk' => false,
                'female' => false,
                'rating' => 4.9,
                'reviews' => 421,
                'image' => 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=300&h=300&fit=crop&auto=format',
                'languages' => ['English'],
            ],
            [
                'name' => 'Dr. Emma Watson',
                'email' => 'e.watson@medibook.com.au',
                'suburb' => 'Chatswood',
                'bulk' => true,
                'female' => true,
                'rating' => 4.8,
                'reviews' => 389,
                'image' => 'https://images.unsplash.com/photo-1527613426441-4da17471b66d?w=300&h=300&fit=crop&auto=format',
                'languages' => ['English', 'French'],
            ],
            [
                'name' => 'Dr. Raj Patel',
                'email' => 'r.patel@medibook.com.au',
                'suburb' => 'Liverpool',
                'bulk' => true,
                'female' => false,
                'rating' => 4.6,
                'reviews' => 167,
                'image' => 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&h=300&fit=crop&q=80',
                'languages' => ['English', 'Gujarati'],
            ],
        ];

        $doctors = [];
        foreach ($doctorsData as $d) {
            $doc = Doctor::create([
                'name' => $d['name'],
                'email' => $d['email'],
                'password' => 'password123',
                'phone' => '02 9' . random_int(100, 999) . ' ' . random_int(1000, 9999),
                'ahpra' => 'MED000' . random_int(1000000, 9999999),
                'specialty' => 'General Practitioner',
                'clinic_name' => $d['suburb'] . ' Medical Centre',
                'clinic_address' => '120 Main St, ' . $d['suburb'] . ' NSW 2000',
                'suburb' => $d['suburb'],
                'bio' => 'Experienced GP providing comprehensive primary care, preventive health, and chronic disease management.',
                'qualifications' => 'MBBS, FRACGP',
                'bulk_billing' => $d['bulk'],
                'consultation_fee' => $d['bulk'] ? 0 : 85,
                'telehealth_available' => true,
                'female' => $d['female'],
                'avg_rating' => $d['rating'],
                'total_reviews' => $d['reviews'],
                'image' => $d['image'],
                'languages' => $d['languages'],
                'specializations' => ['Preventive Care', 'Chronic Disease', 'Women\'s Health'],
                'fees' => [
                    'standard' => $d['bulk'] ? 'Bulk Billing (Medicare)' : '$85',
                    'telehealth' => $d['bulk'] ? 'Bulk Billing' : '$85',
                    'long' => $d['bulk'] ? 'Bulk Billing' : '$120',
                ],
                'default_hours' => [
                    'mon' => '8:00-18:00', 'tue' => '8:00-18:00', 'wed' => '8:00-18:00',
                    'thu' => '8:00-18:00', 'fri' => '8:00-18:00',
                ],
                'status' => 'active',
            ]);
            $doctors[] = $doc;

            for ($day = 0; $day < 14; $day++) {
                $date = now()->addDays($day);
                if (in_array($date->dayOfWeek, [0, 6], true)) {
                    continue;
                }
                $dateStr = $date->toDateString();
                foreach ([9, 10, 11, 14, 15, 16] as $hour) {
                    ScheduleSlot::create([
                        'doctor_id' => $doc->id,
                        'date' => $dateStr,
                        'hour' => $hour,
                        'type' => 'available',
                    ]);
                }
            }
        }

        $chat->welcomeDoctors();

        $availability = app(\App\Services\DoctorAvailabilityService::class);
        foreach ($doctors as $doc) {
            $availability->syncFromDefaultHours($doc);
        }

        $primaryDoctor = $doctors[0];
        $secondDoctor = $doctors[1];

        Appointment::create([
            'patient_id' => $patient->id,
            'doctor_id' => $primaryDoctor->id,
            'date' => now()->toDateString(),
            'time' => '10:00 AM',
            'type' => 'telehealth',
            'reason' => 'Blood pressure follow-up',
            'status' => 'confirmed',
            'fee' => 0,
        ]);

        Appointment::create([
            'patient_id' => $patient2->id,
            'doctor_id' => $primaryDoctor->id,
            'date' => now()->toDateString(),
            'time' => '2:30 PM',
            'type' => 'in-person',
            'reason' => 'Skin check',
            'status' => 'confirmed',
            'fee' => 0,
        ]);

        $appt1 = Appointment::create([
            'patient_id' => $patient->id,
            'doctor_id' => $primaryDoctor->id,
            'date' => now()->addDays(2)->toDateString(),
            'time' => '2:30 PM',
            'type' => 'in-person',
            'reason' => 'General check-up',
            'status' => 'confirmed',
            'fee' => 0,
            'notes' => 'Annual health review',
        ]);

        $appt2 = Appointment::create([
            'patient_id' => $patient->id,
            'doctor_id' => $secondDoctor->id,
            'date' => now()->addDays(5)->toDateString(),
            'time' => '10:00 AM',
            'type' => 'telehealth',
            'reason' => 'Follow-up blood pressure',
            'status' => 'confirmed',
            'fee' => 85,
        ]);

        Appointment::create([
            'patient_id' => $patient->id,
            'doctor_id' => $primaryDoctor->id,
            'date' => now()->subDays(3)->toDateString(),
            'time' => '11:00 AM',
            'type' => 'in-person',
            'reason' => 'Completed check-up',
            'status' => 'completed',
            'fee' => 0,
        ]);

        Appointment::create([
            'patient_id' => $patient->id,
            'doctor_id' => $primaryDoctor->id,
            'date' => now()->subDays(10)->toDateString(),
            'time' => '9:30 AM',
            'type' => 'telehealth',
            'reason' => 'Previous telehealth consult',
            'status' => 'confirmed',
            'fee' => 0,
        ]);

        Appointment::create([
            'patient_id' => $patient2->id,
            'doctor_id' => $doctors[2]->id,
            'date' => now()->addDays(3)->toDateString(),
            'time' => '11:00 AM',
            'type' => 'in-person',
            'reason' => 'Medication review',
            'status' => 'confirmed',
            'fee' => 0,
        ]);

        $chat->welcomeAppointment($patient, $primaryDoctor);
        $chat->welcomeAppointment($patient, $secondDoctor);

        MedicalRecord::create([
            'patient_id' => $patient->id,
            'doctor_id' => $primaryDoctor->id,
            'type' => 'result',
            'title' => 'Full Blood Count',
            'content' => 'Haemoglobin, WCC, platelets all within normal limits.',
            'date' => now()->subDays(10),
        ]);

        MedicalRecord::create([
            'patient_id' => $patient->id,
            'doctor_id' => $primaryDoctor->id,
            'type' => 'note',
            'title' => 'Consultation note',
            'content' => 'Discussed asthma action plan. Salbutamol PRN advised.',
            'date' => now()->subDays(14),
        ]);

        MedicalRecord::create([
            'patient_id' => $patient->id,
            'doctor_id' => $primaryDoctor->id,
            'type' => 'referral',
            'title' => 'Referral to respiratory specialist',
            'content' => 'For review of persistent wheeze despite standard therapy.',
            'date' => now()->subDays(7),
        ]);

        Prescription::create([
            'patient_id' => $patient->id,
            'doctor_id' => $primaryDoctor->id,
            'drug' => 'Salbutamol',
            'dose' => '100mcg',
            'directions' => '2 puffs when required for wheeze',
            'repeats' => 2,
            'indication' => 'Asthma',
            'issued_at' => now()->subDays(30),
        ]);

        Prescription::create([
            'patient_id' => $patient2->id,
            'doctor_id' => $doctors[2]->id,
            'drug' => 'Perindopril',
            'dose' => '5mg',
            'directions' => 'One tablet daily in the morning',
            'repeats' => 5,
            'indication' => 'Hypertension',
            'issued_at' => now()->subDays(14),
        ]);

        Invoice::create([
            'patient_id' => $patient->id,
            'appointment_id' => $appt1->id,
            'invoice_number' => 'INV-2026-00001',
            'amount' => 41.40,
            'type' => 'bulk',
            'status' => 'paid',
            'issued_at' => now()->subDays(3),
        ]);

        Invoice::create([
            'patient_id' => $patient->id,
            'appointment_id' => $appt2->id,
            'invoice_number' => 'INV-2026-00002',
            'amount' => 85,
            'type' => 'private',
            'status' => 'pending',
            'issued_at' => now(),
        ]);

        AppNotification::create([
            'account_type' => 'patient',
            'account_id' => $patient->id,
            'type' => 'appointments',
            'title' => 'Appointment Reminder',
            'message' => 'You have an upcoming appointment with Dr. Sarah Mitchell.',
            'priority' => 'high',
        ]);

        SystemLog::create([
            'level' => 'success',
            'action' => 'Initial MediBook data loaded into MySQL',
            'actor' => 'System',
            'ip' => '127.0.0.1',
            'details' => 'Admin, patients, doctors, appointments, records, and messages seeded.',
        ]);

        $this->command?->info('Seeded: admin@medibook.com.au, 2 patients, 6 doctors (password: password123)');
    }
}
