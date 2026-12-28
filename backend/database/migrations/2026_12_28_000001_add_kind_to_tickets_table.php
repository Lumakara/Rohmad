<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Kolom `kind` untuk menyatukan tiket layanan + permintaan konsultasi
 * dalam satu daftar "Permintaan" di dashboard admin.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tickets', function (Blueprint $table) {
            $table->enum('kind', ['konsultasi', 'tiket'])->default('tiket')->after('id');
        });
    }

    public function down(): void
    {
        Schema::table('tickets', function (Blueprint $table) {
            $table->dropColumn('kind');
        });
    }
};
