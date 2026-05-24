<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('admins') && !Schema::hasColumn('admins', 'nav_badges_seen')) {
            Schema::table('admins', function (Blueprint $table) {
                $table->json('nav_badges_seen')->nullable()->after('status');
            });
        }

        if (Schema::hasTable('doctors') && !Schema::hasColumn('doctors', 'nav_badges_seen')) {
            Schema::table('doctors', function (Blueprint $table) {
                $table->json('nav_badges_seen')->nullable()->after('status');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('admins') && Schema::hasColumn('admins', 'nav_badges_seen')) {
            Schema::table('admins', function (Blueprint $table) {
                $table->dropColumn('nav_badges_seen');
            });
        }

        if (Schema::hasTable('doctors') && Schema::hasColumn('doctors', 'nav_badges_seen')) {
            Schema::table('doctors', function (Blueprint $table) {
                $table->dropColumn('nav_badges_seen');
            });
        }
    }
};
