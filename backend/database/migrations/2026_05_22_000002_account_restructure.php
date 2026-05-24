<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('system_logs');
        Schema::dropIfExists('messages');
        Schema::dropIfExists('conversation_participants');
        Schema::dropIfExists('conversations');
        Schema::dropIfExists('refresh_tokens');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('schedule_slots');
        Schema::dropIfExists('schedules');
        Schema::dropIfExists('prescriptions');
        Schema::dropIfExists('medical_records');
        Schema::dropIfExists('appointments');
        Schema::dropIfExists('doctor_applications');
        Schema::dropIfExists('doctors');
        Schema::dropIfExists('patient_profiles');
        Schema::dropIfExists('patients');
        Schema::dropIfExists('admins');

        Schema::create('admins', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            $table->string('status')->default('active');
            $table->timestamps();
        });

        Schema::create('patients', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            $table->string('phone')->nullable();
            $table->unsignedTinyInteger('age')->nullable();
            $table->string('gender')->nullable();
            $table->date('date_of_birth')->nullable();
            $table->string('address')->nullable();
            $table->string('medicare_number')->nullable();
            $table->string('emergency_contact_name')->nullable();
            $table->string('emergency_contact_phone')->nullable();
            $table->string('blood_type')->nullable();
            $table->json('allergies')->nullable();
            $table->json('conditions')->nullable();
            $table->json('notification_prefs')->nullable();
            $table->string('status')->default('pending');
            $table->timestamps();
        });

        Schema::create('doctors', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            $table->string('phone')->nullable();
            $table->string('ahpra')->nullable();
            $table->string('specialty')->default('General Practitioner');
            $table->string('clinic_name')->nullable();
            $table->string('clinic_address')->nullable();
            $table->string('suburb')->nullable();
            $table->text('bio')->nullable();
            $table->string('qualifications')->nullable();
            $table->boolean('bulk_billing')->default(false);
            $table->boolean('telehealth_available')->default(true);
            $table->boolean('female')->default(false);
            $table->decimal('avg_rating', 3, 1)->default(4.5);
            $table->unsignedInteger('total_reviews')->default(0);
            $table->string('image')->nullable();
            $table->json('languages')->nullable();
            $table->json('specializations')->nullable();
            $table->json('fees')->nullable();
            $table->json('default_hours')->nullable();
            $table->string('status')->default('active');
            $table->timestamps();
        });

        Schema::create('doctor_applications', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('email')->unique();
            $table->string('password');
            $table->string('phone')->nullable();
            $table->string('ahpra');
            $table->string('specialty');
            $table->string('resume_path')->nullable();
            $table->json('documents')->nullable();
            $table->text('cover_letter')->nullable();
            $table->string('status')->default('pending');
            $table->text('admin_notes')->nullable();
            $table->foreignId('approved_doctor_id')->nullable()->constrained('doctors')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained('patients')->cascadeOnDelete();
            $table->foreignId('doctor_id')->constrained('doctors')->cascadeOnDelete();
            $table->date('date');
            $table->string('time');
            $table->string('type')->default('in-person');
            $table->string('reason')->nullable();
            $table->string('status')->default('confirmed');
            $table->text('notes')->nullable();
            $table->decimal('fee', 8, 2)->nullable();
            $table->timestamps();
        });

        Schema::create('medical_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained('patients')->cascadeOnDelete();
            $table->foreignId('doctor_id')->nullable()->constrained('doctors')->nullOnDelete();
            $table->string('type');
            $table->string('title');
            $table->text('content')->nullable();
            $table->date('date');
            $table->string('file_url')->nullable();
            $table->timestamps();
        });

        Schema::create('prescriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained('patients')->cascadeOnDelete();
            $table->foreignId('doctor_id')->constrained('doctors')->cascadeOnDelete();
            $table->string('drug');
            $table->string('dose');
            $table->text('directions');
            $table->unsignedTinyInteger('repeats')->default(0);
            $table->string('indication')->nullable();
            $table->timestamp('issued_at');
            $table->timestamps();
        });

        Schema::create('conversations', function (Blueprint $table) {
            $table->id();
            $table->string('title')->nullable();
            $table->timestamps();
        });

        Schema::create('conversation_participants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained()->cascadeOnDelete();
            $table->string('participant_type');
            $table->unsignedBigInteger('participant_id');
            $table->timestamps();
            $table->unique(['conversation_id', 'participant_type', 'participant_id'], 'conv_participant_unique');
        });

        Schema::create('telehealth_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained()->cascadeOnDelete();
            $table->string('sender_type');
            $table->unsignedBigInteger('sender_id');
            $table->string('receiver_type');
            $table->unsignedBigInteger('receiver_id');
            $table->text('text')->nullable();
            $table->string('type')->default('text');
            $table->json('metadata')->nullable();
            $table->boolean('read')->default(false);
            $table->timestamp('sent_at');
            $table->timestamps();
        });

        Schema::create('schedule_slots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->unsignedTinyInteger('hour');
            $table->string('type')->default('available');
            $table->foreignId('appointment_id')->nullable()->constrained()->nullOnDelete();
            $table->string('patient_name')->nullable();
            $table->string('reason')->nullable();
            $table->timestamps();
            $table->unique(['doctor_id', 'date', 'hour']);
        });

        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained('patients')->cascadeOnDelete();
            $table->foreignId('appointment_id')->nullable()->constrained()->nullOnDelete();
            $table->decimal('amount', 8, 2);
            $table->string('type')->default('private');
            $table->string('status')->default('pending');
            $table->timestamp('issued_at');
            $table->timestamps();
        });

        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->string('account_type');
            $table->unsignedBigInteger('account_id');
            $table->string('type')->default('general');
            $table->string('title');
            $table->text('message');
            $table->string('priority')->default('normal');
            $table->boolean('read')->default(false);
            $table->timestamps();
        });

        Schema::create('refresh_tokens', function (Blueprint $table) {
            $table->id();
            $table->string('account_type');
            $table->unsignedBigInteger('account_id');
            $table->string('token', 64)->unique();
            $table->timestamp('expires_at');
            $table->timestamps();
        });

        Schema::create('system_logs', function (Blueprint $table) {
            $table->id();
            $table->string('level')->default('info');
            $table->string('action');
            $table->string('actor')->nullable();
            $table->string('ip')->nullable();
            $table->text('details')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system_logs');
        Schema::dropIfExists('refresh_tokens');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('schedule_slots');
        Schema::dropIfExists('telehealth_messages');
        Schema::dropIfExists('conversation_participants');
        Schema::dropIfExists('conversations');
        Schema::dropIfExists('prescriptions');
        Schema::dropIfExists('medical_records');
        Schema::dropIfExists('appointments');
        Schema::dropIfExists('doctor_applications');
        Schema::dropIfExists('doctors');
        Schema::dropIfExists('patients');
        Schema::dropIfExists('admins');
    }
};
