<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('client_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('matter_id')->constrained('matters')->onDelete('cascade');
            $table->enum('sender', ['klien', 'sapahukum'])->default('sapahukum');
            $table->enum('channel', ['portal', 'whatsapp', 'email'])->default('portal');
            $table->text('message');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('client_messages');
    }
};
