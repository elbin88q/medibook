<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('doctor_applications')) {
            return;
        }

        DB::table('doctor_applications')
            ->where('status', 'more_info')
            ->update(['status' => 'rejected']);
    }

    public function down(): void
    {
        // Cannot reliably restore prior more_info status
    }
};
