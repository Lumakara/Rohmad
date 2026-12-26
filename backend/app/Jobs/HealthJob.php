<?php

namespace App\Jobs;

use App\Services\SystemHealthService;
use App\Services\Notifications\Telegram\TelegramClient;
use App\Services\Notifications\Telegram\TelegramMonitorMessages;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class HealthJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;
    public int $timeout = 300;

    public function handle(SystemHealthService $service): void
    {
        $result = $service->run();
        if ($result['alert']) {
            $client = TelegramClient::monitoring();
            if ($client->isConfigured()) {
                $client->sendMessage(TelegramMonitorMessages::systemHealth($result['checks'], false));
            } else {
                Log::info('Health alert (bot monitoring belum dikonfigurasi)', ['checks' => $result['checks']]);
            }
        }
    }
}
