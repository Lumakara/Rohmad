<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('matter_id')->constrained('matters')->onDelete('cascade');
            $table->string('file_name');       // nama asli file
            $table->string('storage_path');    // path di private storage
            $table->string('mime_type');
            $table->integer('size')->default(0);
            $table->enum('status', ['belum-diunggah', 'menunggu-verifikasi', 'terverifikasi', 'perlu-perbaikan'])->default('belum-diunggah');
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('documents');
    }
};
