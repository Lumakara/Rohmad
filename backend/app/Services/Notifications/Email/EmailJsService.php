<?php

namespace App\Services\Notifications\Email;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * EmailJS REST API client (server-side).
 *
 * API: POST https://api.emailjs.com/api/v1.0/email/send
 * Body: {service_id, template_id, recipient, subject, html, reply_to?, user_id?}
 * Auth: Authorization: Bearer <private_key>
 *
 * Semua kredensial dari env server (config/emailjs.php).
 */
class EmailJsService
{
    public function isConfigured(): bool
    {
        $c = config('emailjs');
        return (bool) $c['enabled'] && $c['service_id'] !== '' && $c['public_key'] !== '' && $c['templates'][$this->templateKey()] !== '';
    }

    /** Template key untuk memeriksa konfigurasi umum. */
    public function templateKey(): string
    {
        return config('emailjs.templates.welcome', '');
    }

    public function send(string $to, string $subject, array $data, string $templateKey): array
    {
        $c = config('emailjs');

        if (! $c['enabled']) {
            return ['ok' => false, 'error' => 'EmailJS dinonaktifkan.'];
        }
        if ($c['service_id'] === '' || $c['public_key'] === '') {
            return ['ok' => false, 'error' => 'EmailJS service_id/public_key kosong.'];
        }
        if ($c['templates'][$templateKey] === '') {
            return ['ok' => false, 'error' => 'Template EmailJS untuk key "'.$templateKey.'" kosong.'];
        }
        if (! filter_var($to, FILTER_VALIDATE_EMAIL)) {
            return ['ok' => false, 'error' => 'Alamat email tidak valid: '.$to];
        }

        $payload = [
            'service_id' => $c['service_id'],
            'template_id' => $c['templates'][$templateKey],
            'recipient' => $to,
            'subject' => $subject,
            'html' => $this->renderHtml($templateKey, $subject, $data),
        ];
        if (! empty($c['reply_to'])) {
            $payload['reply_to'] = $c['reply_to'];
        }

        $headers = [
            'Content-Type' => 'application/json',
            'Authorization' => 'Bearer '.$c['private_key'],
        ];

        try {
            $res = Http::timeout((int) $c['timeout'])->withHeaders($headers)->post($c['api_base'], $payload);
            if (! $res->successful()) {
                return ['ok' => false, 'error' => 'HTTP '.$res->status().' — '.mb_substr((string) $res->body(), 0, 200)];
            }
            return ['ok' => true, 'raw' => $res->json()];
        } catch (\Throwable $e) {
            Log::warning('EmailJS send exception', ['error' => $e->getMessage()]);
            return ['ok' => false, 'error' => $e->getMessage()];
        }
    }

    public function isConfiguredFor(string $templateKey): bool
    {
        $c = config('emailjs');
        return (bool) $c['enabled'] && $c['service_id'] !== '' && $c['public_key'] !== '' && $c['templates'][$templateKey] !== '';
    }

    private function renderHtml(string $templateKey, string $subject, array $data): string
    {
        // Template ID diisi di EmailJS dashboard; di sini render sederhana
        // sebagai bentuk aman jika template kurang lengkap. EmailJS menerima
        // 'text' sebagai fallback template.
        $parts = [$subject];
        foreach ($data as $key => $value) {
            if ($value === null || $value === '') continue;
            $parts[] = $key.': '.(is_string($value) ? $value : json_encode($value));
        }
        return implode("\n", $parts);
    }
}
