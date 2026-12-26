<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('consultation_requests', function (Blueprint $table) {
            $table->id();
            $table->string('reference')->unique();
            $table->foreignId('client_id')->nullable()->constrained('clients')->onDelete('set null');
            $table->foreignId('advocate_id')->nullable()->constrained('advocates')->onDelete('set null');
            $table->enum('contact_channel', ['formulir', 'whatsapp', 'booking'])->default('formulir');
            $table->text('message');
            $table->enum('status', ['baru', 'menunggu-konfirmasi', 'terjadwal', 'selesai', 'dibatalkan'])->default('baru');
            $table->timestamp('scheduled_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('consultation_requests');
    }
};
