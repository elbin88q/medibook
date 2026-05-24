<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->string('reference', 32)->nullable()->unique()->after('id');
        });

        foreach (DB::table('appointments')->whereNull('reference')->get() as $row) {
            $year = $row->created_at ? date('Y', strtotime($row->created_at)) : date('Y');
            DB::table('appointments')->where('id', $row->id)->update([
                'reference' => 'MBK-' . $year . '-' . str_pad((string) $row->id, 5, '0', STR_PAD_LEFT),
            ]);
        }
    }

    public function down(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->dropColumn('reference');
        });
    }
};
