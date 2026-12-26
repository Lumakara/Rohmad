<?php

namespace App\Services\Notifications\Telegram;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Telegram Bot API client — dipakai bersama monitoring & backup bot.
 *
 * Token hanya disimpan di backend/.env, tidak pernah dikirim ke frontend.
 * Semua error non-fatal: caller (Job) yang memutuskan retry.
 */
class TelegramClient
{
    public function __construct(
        private readonly string $botToken,
        private readonly ?string $chatId = null,
        private readonly int $timeout = 15,
    ) {}

    public static function monitoring(): self
    {
        return new self(
            (string) config('telegram.monitoring.bot_token'),
            config('telegram.monitoring.chat_id'),
            (int) config('telegram.timeout', 15),
        );
    }

    public static function backup(): self
    {
        return new self(
            (string) config('telegram.backup.bot_token'),
            config('telegram.backup.chat_id'),
            (int) config('telegram.timeout', 15),
        );
    }

    public function isConfigured(): bool
    {
        return $this->botToken !== '' && $this->chatId !== null && $this->chatId !== '';
    }

    /**
     * Kirim pesan HTML.
     *
     * @return array{ok: bool, message_id?: int, error?: string, raw?: mixed}
     */
    public function sendMessage(string $text, ?int $replyToMessageId = null, array $inlineKeyboard = [], ?string $chatIdOverride = null): array
    {
        $chat = $chatIdOverride ?? $this->chatId;
        if ($this->botToken === '' || $chat === null || $chat === '') {
            return ['ok' => false, 'error' => 'Telegram bot belum dikonfigurasi (token/chat_id kosong).'];
        }

        $text = $this->truncate($text);
        $payload = [
            'chat_id' => $chat,
            'text' => $text,
            'parse_mode' => (string) config('telegram.parse_mode', 'HTML'),
            'disable_web_page_preview' => true,
        ];
        if ($replyToMessageId) {
            $payload['reply_to_message_id'] = $replyToMessageId;
        }
        if (! empty($inlineKeyboard)) {
            $payload['reply_markup'] = json_encode(['inline_keyboard' => $inlineKeyboard]);
        }

        try {
            $res = Http::timeout($this->timeout)->post(
                $this->url('sendMessage'),
                $payload,
            );
            $json = $res->json();
            if ($res->successful() && ($json['ok'] ?? false)) {
                return ['ok' => true, 'message_id' => (int) ($json['result']['message_id'] ?? 0), 'raw' => $json];
            }
            $desc = (string) ($json['description'] ?? ('HTTP '.$res->status()));
            Log::warning('Telegram sendMessage failed', ['status' => $res->status(), 'desc' => $desc]);
            return ['ok' => false, 'error' => $desc, 'raw' => $json];
        } catch (\Throwable $e) {
            Log::warning('Telegram sendMessage exception', ['error' => $e->getMessage()]);
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    /**
     * Upload dokumen (backup bot). `chunked` ditangani BackupUploader di luar sini.
     *
     * @return array{ok: bool, file_id?: string, message_id?: int, error?: string}
     */
    public function sendDocument(string $absolutePath, ?string $caption = null): array
    {
        if (! $this->isConfigured()) {
            return ['ok' => false, 'error' => 'Telegram bot belum dikonfigurasi.'];
        }
        if (! is_file($absolutePath)) {
            return ['ok' => false, 'error' => 'File backup tidak ditemukan.'];
        }

        try {
            $stream = fopen($absolutePath, 'r');
            $res = Http::timeout(120)
                ->attach('document', $stream, basename($absolutePath))
                ->post($this->url('sendDocument'), array_filter([
                    'chat_id' => $this->chatId,
                    'caption' => $caption,
                    'parse_mode' => 'HTML',
                ]));
            if (is_resource($stream)) {
                fclose($stream);
            }
            $json = $res->json();
            if ($res->successful() && ($json['ok'] ?? false)) {
                return [
                    'ok' => true,
                    'file_id' => (string) ($json['result']['document']['file_id'] ?? ''),
                    'message_id' => (int) ($json['result']['message_id'] ?? 0),
                ];
            }
            return ['ok' => false, 'error' => (string) ($json['description'] ?? ('HTTP '.$res->status()))];
        } catch (\Throwable $e) {
            Log::warning('Telegram sendDocument exception', ['error' => $e->getMessage()]);
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    /**
     * Jawab callback query (tombol inline) supaya spinner berhenti.
     */
    public function answerCallbackQuery(string $callbackQueryId, string $text = ''): array
    {
        if ($this->botToken === '') {
            return ['ok' => false, 'error' => 'token kosong'];
        }
        try {
            $res = Http::timeout($this->timeout)->post($this->url('answerCallbackQuery'), [
                'callback_query_id' => $callbackQueryId,
                'text' => $text,
            ]);
            return ['ok' => $res->successful(), 'raw' => $res->json()];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    /**
     * Daftarkan webhook ke Telegram. Dipakai oleh `php artisan telegram:webhook`.
     */
    public function setWebhook(string $publicUrl, string $secretToken = ''): array
    {
        if ($this->botToken === '') {
            return ['ok' => false, 'error' => 'token kosong'];
        }
        try {
            $res = Http::timeout($this->timeout)->post($this->url('setWebhook'), array_filter([
                'url' => $publicUrl,
                'secret_token' => $secretToken,
                'allowed_updates' => json_encode(['message', 'callback_query']),
            ]));
            return ['ok' => $res->successful(), 'raw' => $res->json()];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    public function getMe(): array
    {
        if ($this->botToken === '') {
            return ['ok' => false, 'error' => 'token kosong'];
        }
        try {
            $res = Http::timeout($this->timeout)->get($this->url('getMe'));
            return ['ok' => $res->successful(), 'raw' => $res->json()];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    public function botToken(): string
    {
        return $this->botToken;
    }

    private function url(string $method): string
    {
        return rtrim((string) config('telegram.api_base', 'https://api.telegram.org/bot'), '/')
            .$this->botToken.'/'.$method;
    }

    private function truncate(string $text): string
    {
        $max = (int) config('telegram.max_message_length', 4096);
        if (mb_strlen($text) <= $max) {
            return $text;
        }
        return mb_substr($text, 0, $max - 20)."\n<i>… pesan dipotong</i>";
    }
}
