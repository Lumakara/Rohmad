<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('services', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('title');
            $table->text('description')->nullable();
            $table->enum('category', ['Hukum', 'Perdata', 'Pidana', 'Bisnis', 'Properti', 'Administrasi'])->default('Hukum');
            $table->decimal('price_from', 15, 2)->nullable();
            $table->boolean('popular')->default(false);
            $table->enum('status', ['draft', 'publish'])->default('draft');
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('services');
    }
};
