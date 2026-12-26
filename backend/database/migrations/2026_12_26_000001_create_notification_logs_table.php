<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_logs', function (Blueprint $table) {
            $table->id();
            $table->string('event');
            $table->string('channel');            // telegram | email
            $table->string('target')->nullable(); // chat_id | email (masked)
            $table->string('status')->default('pending'); // pending|sent|failed|skipped
            $table->string('subject')->nullable();
            $table->text('error')->nullable();
            $table->longText('payload')->nullable();
            $table->string('related_type')->nullable();
            $table->unsignedBigInteger('related_id')->nullable();
            $table->unsignedInteger('attempts')->default(0);
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            // idempotensi: satu event per objek per channel
            $table->unique(['event', 'channel', 'related_type', 'related_id'], 'notification_dedupe');
            $table->index(['status', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_logs');
    }
};
