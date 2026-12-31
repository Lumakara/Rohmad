<?php

namespace App\Http\Controllers;

use App\Services\Notifications\Telegram\TelegramClient;
use App\Services\Notifications\Telegram\TelegramCommandHandler;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/**
 * Webhook Telegram (monitoring & backup bot).
 *
 * Keamanan:
 * - Telegram mengirim header X-Telegram-Bot-Api-Secret-Token; dicocokkan
 *   dengan TELEGRAM_WEBHOOK_SECRET. Cocok → proses; tidak → 403.
 * - Selalu balas 200 cepat; pemrosesan perintah sinkron (ringan, read-only).
 */
class TelegramWebhookController extends Controller
{
    public function __invoke(Request $request)
    {
        $secret = (string) config('telegram.monitoring.webhook_secret');
        $received = (string) $request->header('X-Telegram-Bot-Api-Secret-Token', '');

        // Fail-closed: secret wajib dikonfigurasi dan request tanpa secret selalu ditolak.
        if ($secret === '') {
            Log::error('Telegram webhook ditolak: TELEGRAM_WEBHOOK_SECRET belum diset');
            return response()->json(['ok' => false], 403);
        }
        if (!hash_equals($secret, $received)) {
            Log::warning('Telegram webhook ditolak: secret token tidak cocok');
            return response()->json(['ok' => false], 403);
        }

        $update = $request->all();
        if ($update === []) {
            return response()->json(['ok' => true]);
        }

        try {
            $handler = new TelegramCommandHandler(TelegramClient::monitoring());
            $result = $handler->handle($update);
            Log::info('Telegram webhook processed', ['result' => $result]);
        } catch (\Throwable $e) {
            // jangan lempar 500 — Telegram akan retry dan spam
            Log::error('Telegram webhook error', ['error' => $e->getMessage()]);
        }

        return response()->json(['ok' => true]);
    }
}
