<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Tabel artikel (artikel blog/publik).
 * Publik bisa baca / admin CRUD penuh.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('articles', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('title');
            $table->string('category')->default('Perdata');
            $table->text('excerpt')->nullable();
            $table->json('body');
            $table->string('author_name')->default('Tim Redaksi Demo');
            $table->enum('status', ['draft', 'publish'])->default('draft');
            $table->string('cover_url')->nullable();
            $table->json('keywords')->nullable();
            $table->integer('reading_minutes')->default(5);
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('articles');
    }
};
