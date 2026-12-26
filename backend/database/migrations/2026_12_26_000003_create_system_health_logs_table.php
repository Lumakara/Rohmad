<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('system_health_logs', function (Blueprint $table) {
            $table->id();
            $table->string('check');
            $table->string('status')->default('unknown'); // ok|warning|critical|unknown
            $table->string('value')->nullable();
            $table->longText('detail')->nullable();       // JSON
            $table->timestamp('checked_at');
            $table->timestamps();

            $table->index(['check', 'checked_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system_health_logs');
    }
};
