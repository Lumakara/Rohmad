<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('matters', function (Blueprint $table) {
            $table->id();
            $table->string('reference')->unique();
            $table->foreignId('client_id')->nullable()->constrained('clients')->onDelete('set null');
            $table->foreignId('advocate_id')->nullable()->constrained('advocates')->onDelete('set null');
            $table->enum('status', ['baru', 'menunggu-konfirmasi', 'terjadwal', 'dalam-penanganan', 'menunggu-informasi', 'selesai', 'dibatalkan'])->default('baru');
            $table->integer('progress_percent')->default(0);
            $table->text('last_update')->nullable();
            $table->text('next_step')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('matters');
    }
};
