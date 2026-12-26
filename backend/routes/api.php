<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\PortalController;
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\ConsultationRequestController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\TelegramWebhookController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\BackupController;

Route::middleware('web')->group(function () {
    // Health publik (UptimeRobot / healthchecks.io)
    Route::get('/health', [HealthController::class, 'show']);

    // Public auth
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);

    // Google OAuth (Socialite)
    Route::get('/auth/google', [AuthController::class, 'redirectToGoogle'])->name('google.login');
    Route::get('/auth/google/callback', [AuthController::class, 'handleGoogleCallback']);

    // Authenticated
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });

    // Katalog layanan (tanpa auth)
    Route::get('/services', [ServiceController::class, 'index']);
    Route::get('/services/{service}', [ServiceController::class, 'show']);

    // Pengunjung publik boleh mengirim permintaan konsultasi
    Route::post('/consultation-requests', [ConsultationRequestController::class, 'store']);

    // Katalog admin (role super-admin / admin-layanan)
    Route::middleware('role:super-admin,admin-layanan')->group(function () {
        Route::post('/services', [ServiceController::class, 'store']);
        Route::put('/services/{service}', [ServiceController::class, 'update']);
        Route::delete('/services/{service}', [ServiceController::class, 'destroy']);

        Route::apiResource('/consultation-requests', ConsultationRequestController::class)->except(['store']);

        // Backup admin (super-admin / admin-layanan)
        Route::get('/admin/backups', [BackupController::class, 'index']);
        Route::post('/admin/backups', [BackupController::class, 'store']);
        Route::get('/admin/backups/{backup}', [BackupController::class, 'show']);
        Route::post('/admin/backups/{backup}/verify', [BackupController::class, 'verify']);
        Route::post('/admin/backups/{backup}/restore', [BackupController::class, 'restore']);

        // Health admin (detail + riwayat)
        Route::get('/admin/health', [HealthController::class, 'runFull']);
        Route::get('/admin/health/logs', [HealthController::class, 'logs']);
    });

    // Portal klien (auth)
    Route::middleware('auth:sanctum')->get('/portal/data', [PortalController::class, 'data']);
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/matters/{matter}/documents', [DocumentController::class, 'index']);
        Route::post('/matters/{matter}/documents', [DocumentController::class, 'store']);
        Route::get('/documents/{document}/download', [DocumentController::class, 'download']);
        Route::delete('/documents/{document}', [DocumentController::class, 'destroy']);
    });
});

// Webhook Telegram (stateless, tidak butuh CSRF/session)
Route::post('/telegram/webhook', TelegramWebhookController::class);