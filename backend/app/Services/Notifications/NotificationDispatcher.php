<?php

namespace App\Services\Notifications;

use App\Models\NotificationLog;
use App\Services\Notifications\Email\EmailJsService;
use App\Services\Notifications\Telegram\TelegramClient;

/**
 * Pengirim notifikasi terpusat: Telegram monitoring + EmailJS.
 *
 * Idempotent: satu kombinasi (event, channel, related_type, related_id)
 * hanya dikirim sekali (dijaga unique index di notification_logs).
 * Semua hasil (sent/failed/skipped) dicatat agar admin bisa audit.
 */
class NotificationDispatcher
{
    public function telegram(
        string $event,
        string $message,
        ?string $relatedType = null,
        ?int $relatedId = null,
        ?string $chatId = null,
    ): ?NotificationLog {
        return $this->dispatch($event, 'telegram', $message, $chatId, $relatedType, $relatedId, mb_substr($event, 0, 120));
    }

    public function email(
        string $event,
        string $recipient,
        string $subject,
        array $templateData,
        string $templateKey = 'welcome',
        ?string $relatedType = null,
        ?int $relatedId = null,
    ): ?NotificationLog {
        return $this->dispatch($event, 'email', '', $recipient, $relatedType, $relatedId, $subject, $templateData, $templateKey);
    }

    private function dispatch(
        string $event,
        string $channel,
        string $message,
        ?string $target,
        ?string $relatedType,
        ?int $relatedId,
        string $subject,
        ?array $templateData = null,
        ?string $templateKey = null,
    ): ?NotificationLog {
        $existing = NotificationLog::query()
            ->where('event', $event)
            ->where('channel', $channel)
            ->where('related_type', $relatedType)
            ->where('related_id', $relatedId)
            ->first();

        if ($existing && in_array($existing->status, [NotificationLog::STATUS_SENT, NotificationLog::STATUS_PENDING], true)) {
            return $existing;
        }

        if (! $existing) {
            try {
                $existing = NotificationLog::create([
                    'event' => $event,
                    'channel' => $channel,
                    'target' => $target,
                    'status' => NotificationLog::STATUS_PENDING,
                    'subject' => $subject,
                    'payload' => $templateData ?? ['text' => $message],
                    'related_type' => $relatedType,
                    'related_id' => $relatedId,
                    'attempts' => 0,
                ]);
            } catch (\Illuminate\Database\UniqueConstraintViolationException) {
                return null; // race: sudah ada
            }
        }

        $existing->increment('attempts');

        $result = $channel === 'telegram'
            ? $this->sendTelegram($message)
            : $this->sendEmail($templateKey ?? 'welcome', $subject, $templateData ?? [], $target);

        $existing->update([
            'status' => $result['ok'] ? NotificationLog::STATUS_SENT : NotificationLog::STATUS_FAILED,
            'sent_at' => $result['ok'] ? now() : null,
            'error' => $result['ok'] ? null : mb_substr((string) ($result['error'] ?? 'unknown'), 0, 2000),
        ]);

        return $existing;
    }

    private function sendTelegram(string $message): array
    {
        $client = TelegramClient::monitoring();
        if (! $client->isConfigured()) {
            return ['ok' => false, 'error' => 'Telegram monitoring bot belum dikonfigurasi (token/chat_id kosong).'];
        }
        return $client->sendMessage($message);
    }

    private function sendEmail(string $templateKey, string $subject, array $data, ?string $recipient): array
    {
        /** @var EmailJsService $emailjs */
        $emailjs = app(EmailJsService::class);

        if (! $recipient) {
            return ['ok' => false, 'error' => 'Email tujuan kosong.'];
        }
        if (! $emailjs->isConfiguredFor($templateKey)) {
            return ['ok' => false, 'error' => 'EmailJS belum dikonfigurasi untuk template "'.$templateKey.'".'];
        }
        return $emailjs->send($recipient, $subject, $data, $templateKey);
    }
}
