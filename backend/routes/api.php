<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\PortalController;
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\ConsultationRequestController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\TelegramWebhookController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\ArticleController;
use App\Http\Controllers\BackupController;
use App\Http\Controllers\AiChatController;
use App\Http\Controllers\PublicProgressController;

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

    // Katalog publik (tanpa auth)
    Route::get('/services', [ServiceController::class, 'index']);
    Route::get('/services/{service}', [ServiceController::class, 'show']);

    // Artikel publik (read-only, tanpa auth)
    Route::get('/public/articles', [ArticleController::class, 'index']);
    Route::get('/public/articles/{article}', [ArticleController::class, 'show']);

    // Live progres publik (read-only, tanpa auth) — dipakai beranda
    Route::get('/public/matters', [PublicProgressController::class, 'index']);

    // Pengunjung publik boleh mengirim permintaan konsultasi
    Route::post('/consultation-requests', [ConsultationRequestController::class, 'store']);

    // Katalog admin (auth dulu, lalu role super-admin / admin-layanan)
    Route::middleware(['auth:sanctum', 'role:super-admin,admin-layanan'])->group(function () {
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

        // CRUD dashboard admin (klien, advokat, invoice, perkara, jadwal)
        Route::get('/admin/clients', [AdminController::class, 'clients']);
        Route::post('/admin/clients', [AdminController::class, 'storeClient']);
        Route::put('/admin/clients/{client}', [AdminController::class, 'updateClient']);
        Route::delete('/admin/clients/{client}', [AdminController::class, 'destroyClient']);

        Route::get('/admin/advocates', [AdminController::class, 'advocates']);
        Route::post('/admin/advocates', [AdminController::class, 'storeAdvocate']);
        Route::put('/admin/advocates/{advocate}', [AdminController::class, 'updateAdvocate']);
        Route::delete('/admin/advocates/{advocate}', [AdminController::class, 'destroyAdvocate']);

        Route::get('/admin/invoices', [AdminController::class, 'invoices']);
        Route::post('/admin/invoices', [AdminController::class, 'storeInvoice']);
        Route::put('/admin/invoices/{invoice}', [AdminController::class, 'updateInvoice']);
        Route::delete('/admin/invoices/{invoice}', [AdminController::class, 'destroyInvoice']);

        Route::get('/admin/matters', [AdminController::class, 'matters']);
        Route::post('/admin/matters', [AdminController::class, 'storeMatter']);
        Route::put('/admin/matters/{matter}', [AdminController::class, 'updateMatter']);
        Route::delete('/admin/matters/{matter}', [AdminController::class, 'destroyMatter']);

        Route::get('/admin/appointments', [AdminController::class, 'appointments']);
        Route::post('/admin/appointments', [AdminController::class, 'storeAppointment']);
        Route::put('/admin/appointments/{appointment}', [AdminController::class, 'updateAppointment']);
        Route::delete('/admin/appointments/{appointment}', [AdminController::class, 'destroyAppointment']);

        Route::get('/admin/articles', [AdminController::class, 'articles']);
        Route::post('/admin/articles', [AdminController::class, 'storeArticle']);
        Route::put('/admin/articles/{article}', [AdminController::class, 'updateArticle']);
        Route::delete('/admin/articles/{article}', [AdminController::class, 'destroyArticle']);

        Route::get('/admin/tickets', [AdminController::class, 'tickets']);
        Route::post('/admin/tickets', [AdminController::class, 'storeTicket']);
        Route::put('/admin/tickets/{ticket}', [AdminController::class, 'updateTicket']);
        Route::delete('/admin/tickets/{ticket}', [AdminController::class, 'destroyTicket']);

        Route::apiResource('/admin/consultation-requests', ConsultationRequestController::class)->except(['store']);
        Route::get('/admin/requests', [AdminController::class, 'requests']);
        Route::post('/admin/content', [AdminController::class, 'storeContent']);
    });

    // Portal klien (auth)
    Route::middleware('auth:sanctum')->get('/portal/data', [PortalController::class, 'data']);
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/matters/{matter}/documents', [DocumentController::class, 'index']);
        Route::post('/matters/{matter}/documents', [DocumentController::class, 'store'])
            ->name('documents.store')
            ->middleware('throttle:5,1');
        Route::get('/documents/{document}/download', [DocumentController::class, 'download'])
            ->name('documents.download');
        Route::delete('/documents/{document}', [DocumentController::class, 'destroy']);
    });
});

// Chat AI proxy (stateless: tanpa session/CSRF; API key tetap di server)
// ponytail: auth wajib di semua route proxy agar tidak terbuka publik.
// Upgrade: ganti throttle per-IP dengan per-user rate limit setelah audit selesai.
Route::post('/neoxr', [AiChatController::class, 'proxy'])->middleware(['auth:sanctum','throttle:30,1']);
Route::get('/neoxr/ping', [AiChatController::class, 'ping'])->middleware('throttle:30,1');

// Webhook Telegram (stateless, tidak butuh CSRF/session)
Route::post('/telegram/webhook', [TelegramWebhookController::class, '__invoke']);