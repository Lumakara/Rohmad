<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Kolom tambahan yang dipakai dashboard admin.
 * Tabel inti (clients/advocates/invoices) sudah ada sejak migrasi 000003/4/11;
 * di sini hanya menambah field presentasi yang dibutuhkan UI.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('clients', function (Blueprint $table) {
            $table->string('display_name')->nullable()->after('name');
            $table->date('client_since')->nullable();
            $table->string('account_email_label')->nullable();
            $table->unsignedInteger('active_matters')->default(0);
        });

        Schema::table('advocates', function (Blueprint $table) {
            $table->string('display_name')->nullable()->after('name');
            $table->string('initials', 4)->nullable();
            $table->string('specialization')->nullable();
            $table->unsignedSmallInteger('capacity')->default(6);
            $table->boolean('is_active')->default(true);
            $table->string('avatar_url')->nullable();
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->string('matter_ref')->nullable();
            $table->string('qr_url')->nullable();
            $table->string('invoice_url')->nullable();
            $table->json('items')->nullable();
            $table->timestamp('issued_at')->nullable();
            $table->timestamp('paid_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('invoices', function (Blueprint $table) {
            $table->dropColumn(['matter_ref', 'qr_url', 'invoice_url', 'items', 'issued_at', 'paid_at']);
        });

        Schema::table('advocates', function (Blueprint $table) {
            $table->dropColumn(['display_name', 'initials', 'specialization', 'capacity', 'is_active', 'avatar_url']);
        });

        Schema::table('clients', function (Blueprint $table) {
            $table->dropColumn(['display_name', 'client_since', 'account_email_label', 'active_matters']);
        });
    }
};
