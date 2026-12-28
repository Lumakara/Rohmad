<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // SPA Sanctum: pakai cookie session + CSRF untuk request dari frontend terdaftar.
        $middleware->statefulApi();
        $middleware->alias([
            'role' => \App\Http\Middleware\CheckRole::class,
            'client-owns-matter' => \App\Http\Middleware\EnsureClientOwnsMatter::class,
        ]);
    })
    ->withSchedule(function (\Illuminate\Console\Scheduling\Schedule $schedule): void {
        // Backup otomatis tiap hari jam 02.00 WIB → antrekan queue, unggah arsip ke bot backup
        $schedule->job(new \App\Jobs\BackupJob('auto', true))->dailyAt('02:00')->timezone('Asia/Jakarta');

        // Pemeriksaan kesehatan tiap 1 jam
        $schedule->job(new \App\Jobs\HealthJob())->hourly()->timezone('Asia/Jakarta');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Selalu JSON untuk API: gagal autentikasi → 401, bukan redirect ke route 'login'.
        $exceptions->shouldRenderJsonWhen(
            fn ($request) => $request->is('api/*') || $request->expectsJson()
        );
    })->create();
