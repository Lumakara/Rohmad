<?php

namespace App\Jobs;

use App\Services\BackupManager;
use App\Services\Notifications\Telegram\TelegramClient;
use App\Services\Notifications\Telegram\TelegramMonitorMessages;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

/**
 * Job backup (auto 24 jam / manual via bot). Setelah selesai, kirim
 * laporan ke Telegram monitoring + unggah arsip ke bot backup bila diminta.
 */
class BackupJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;
    public int $timeout = 900;

    public function __construct(
        public readonly string $kind = 'auto',
        public readonly bool $uploadToTelegram = false,
    ) {}

    public function handle(BackupManager $manager): void
    {
        $history = $manager->run($this->kind, $this->uploadToTelegram);

        // laporan ke bot monitoring
        $monitor = TelegramClient::monitoring();
        if ($monitor->isConfigured()) {
            $monitor->sendMessage(TelegramMonitorMessages::backupDone(
                $history->status === 'success',
                $history->name,
                $history->size_bytes,
                $history->error,
            ));
        } else {
            Log::info('Backup selesai (bot monitoring belum dikonfigurasi)', [
                'history' => $history->id,
                'status' => $history->status,
            ]);
        }
    }
}
