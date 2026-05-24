<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('doctor_applications')) {
            return;
        }

        if (!Schema::hasColumn('doctor_applications', 'female')) {
            Schema::table('doctor_applications', function (Blueprint $table) {
                $table->boolean('female')->default(false)->after('specialty');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('doctor_applications') && Schema::hasColumn('doctor_applications', 'female')) {
            Schema::table('doctor_applications', function (Blueprint $table) {
                $table->dropColumn('female');
            });
        }
    }
};
