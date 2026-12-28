<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tiket layanan pelanggan (dipakai TicketHybridPanel + Monitoring).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tickets', function (Blueprint $table) {
            $table->id();
            $table->string('customer_code');
            $table->string('client_name');
            $table->string('category')->default('Umum');
            $table->enum('status', ['Baru', 'Diproses', 'Menunggu Klien', 'Eskalasi', 'Selesai'])->default('Baru');
            $table->enum('priority', ['Rendah', 'Normal', 'Tinggi', 'Mendesak'])->default('Normal');
            $table->string('assigned_to')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tickets');
    }
};
