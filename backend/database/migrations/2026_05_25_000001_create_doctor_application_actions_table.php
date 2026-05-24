<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('doctor_application_actions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_application_id')->constrained('doctor_applications')->cascadeOnDelete();
            $table->string('action');
            $table->string('from_status')->nullable();
            $table->string('to_status')->nullable();
            $table->string('actor_type')->default('system');
            $table->unsignedBigInteger('actor_id')->nullable();
            $table->string('actor_name')->nullable();
            $table->text('notes')->nullable();
            $table->string('ip')->nullable();
            $table->timestamps();
        });

        if (!Schema::hasTable('doctor_applications')) {
            return;
        }

        $applications = DB::table('doctor_applications')->orderBy('id')->get();
        foreach ($applications as $app) {
            DB::table('doctor_application_actions')->insert([
                'doctor_application_id' => $app->id,
                'action' => 'submitted',
                'from_status' => null,
                'to_status' => 'pending',
                'actor_type' => 'applicant',
                'actor_name' => $app->name,
                'notes' => null,
                'ip' => null,
                'created_at' => $app->created_at,
                'updated_at' => $app->created_at,
            ]);

            if ($app->status !== 'pending') {
                DB::table('doctor_application_actions')->insert([
                    'doctor_application_id' => $app->id,
                    'action' => $app->status,
                    'from_status' => 'pending',
                    'to_status' => $app->status,
                    'actor_type' => 'admin',
                    'actor_name' => 'Administrator',
                    'notes' => $app->admin_notes,
                    'ip' => null,
                    'created_at' => $app->updated_at,
                    'updated_at' => $app->updated_at,
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('doctor_application_actions');
    }
};
