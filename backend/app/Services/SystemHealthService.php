<?php

namespace App\Services;

use App\Models\SystemHealthLog;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Pemeriksaan kesehatan sistem: database, queue, disk, backup terakhir,
 * dan state notifikasi. Hasil disimpan ke system_health_logs.
 */
class SystemHealthService
{
    public function run(): array
    {
        $checks = [];

        // Database
        try {
            DB::connection()->getPdo();
            $checks['database'] = ['status' => 'ok', 'value' => 'Terhubung', 'detail' => ['driver' => config('database.default')]];
        } catch (\Throwable $e) {
            $checks['database'] = ['status' => 'critical', 'value' => 'Gagal', 'detail' => ['error' => $e->getMessage()]];
        }

        // Queue
        try {
            $driver = (string) config('queue.default');
            $checks['queue'] = ['status' => 'ok', 'value' => $driver, 'detail' => ['connection' => $driver]];
        } catch (\Throwable $e) {
            $checks['queue'] = ['status' => 'warning', 'value' => 'Tidak diketahui', 'detail' => ['error' => $e->getMessage()]];
        }

        // Disk
        $free = @disk_free_space(base_path());
        $total = @disk_total_space(base_path());
        if ($free !== false && $total !== false && $total > 0) {
            $usedPct = round(100 - ($free / $total * 100), 1);
            $warn = (int) config('notifications.thresholds.disk_warn_percent', 80);
            $crit = (int) config('notifications.thresholds.disk_crit_percent', 90);
            $status = $usedPct >= $crit ? 'critical' : ($usedPct >= $warn ? 'warning' : 'ok');
            $checks['disk'] = [
                'status' => $status,
                'value' => $usedPct.'% digunakan',
                'detail' => ['free_bytes' => (int) $free, 'total_bytes' => (int) $total],
            ];
        } else {
            $checks['disk'] = ['status' => 'unknown', 'value' => 'N/A', 'detail' => []];
        }

        // Backup terakhir
        $lastBackup = \App\Models\BackupHistory::orderByDesc('created_at')->first();
        if ($lastBackup) {
            $ok = $lastBackup->status === 'success' || $lastBackup->status === 'verified';
            $age = $lastBackup->finished_at ? now()->diffInHours($lastBackup->finished_at) : null;
            $checks['backup'] = [
                'status' => $ok ? 'ok' : 'warning',
                'value' => $lastBackup->name.' ('.$lastBackup->status.')',
                'detail' => [
                    'age_hours' => $age,
                    'size_bytes' => $lastBackup->size_bytes,
                    'checksum' => $lastBackup->checksum,
                ],
            ];
        } else {
            $checks['backup'] = ['status' => 'warning', 'value' => 'Belum ada backup', 'detail' => []];
        }

        // Notifikasi terakhir (gagal?)
        $failed = \App\Models\NotificationLog::where('status', \App\Models\NotificationLog::STATUS_FAILED)->count();
        $checks['notifications'] = [
            'status' => $failed === 0 ? 'ok' : 'warning',
            'value' => $failed.' notifikasi gagal',
            'detail' => ['failed_count' => $failed],
        ];

        // simpan
        $checkedAt = now();
        foreach ($checks as $name => $row) {
            SystemHealthLog::create([
                'check' => $name,
                'status' => $row['status'],
                'value' => $row['value'],
                'detail' => $row['detail'],
                'checked_at' => $checkedAt,
            ]);
        }

        // Kirim peringatan Telegram bila ada status critical/warning
        $alert = collect($checks)->contains(fn ($r) => in_array($r['status'], ['warning', 'critical'], true));
        if ($alert && config('telegram.monitoring.bot_token') !== '') {
            try {
                $msg = \App\Services\Notifications\Telegram\TelegramMonitorMessages::systemHealth($checks, true);
                $client = \App\Services\Notifications\Telegram\TelegramClient::monitoring();
                $client->sendMessage($msg);
            } catch (\Throwable $e) {
                Log::warning('Gagal kirim health alert Telegram', ['error' => $e->getMessage()]);
            }
        }

        return ['checks' => $checks, 'alert' => $alert, 'checked_at' => $checkedAt];
    }
}
