<?php

namespace App\Services\Notifications\Telegram;

use Illuminate\Support\Facades\Log;

/**
 * Pemesan pesan untuk backup bot — terpisah dari monitoring bot.
 */
class TelegramBackupService
{
    public function __construct(private readonly TelegramClient $client) {}

    public function sendReport(string $message, array $keyboard = []): array
    {
        Log::info('Telegram backup service sending report', ['len' => mb_strlen($message)]);
        return $this->client->sendMessage($message, null, $keyboard);
    }

    public function uploadDocument(string $absolutePath, ?string $caption = null): array
    {
        return $this->client->sendDocument($absolutePath, $caption);
    }

    public function isConfigured(): bool
    {
        return $this->client->isConfigured();
    }
}
