<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

/**
 * Proxy Neoxr sisi server.
 *
 * API key Neoxr hanya ada di server (.env), browser tidak pernah mengirim key.
 * Frontend memanggil `POST /api/neoxr` dengan { messages, guardrail }.
 * Di sini key ditambahkan dan dua provider dicoba (gemini_chat lalu gpt-pro).
 */
class AiChatController extends Controller
{
    private const NEOXR_ROUTES = [
        'gemini_chat' => '/api/gemini-chat',
        'chatgpt_3' => '/api/gpt-pro',
    ];

    private function apiKey(): ?string
    {
        $key = (string) config('services.neoxr.api_key', env('NEOXR_API_KEY'));

        return $key !== '' ? $key : null;
    }

    /**
     * Chat proxy. Menerima JSON { messages: [{role, content}], guardrail? }.
     */
    public function proxy(Request $request): JsonResponse
    {
        $key = $this->apiKey();
        if (! $key) {
            return response()->json(['error' => 'NEOXR_API_KEY belum diatur di server.'], 503);
        }

        $body = $request->validate([
            'messages' => ['required', 'array', 'min:1'],
            'messages.*.role' => ['required', 'in:user,assistant'],
            'messages.*.content' => ['required', 'string', 'max:20000'],
            'guardrail' => ['nullable', 'string', 'max:4000'],
        ]);

        $prompt = collect($body['messages'])
            ->map(fn ($m) => ($m['role'] === 'user' ? 'Pengguna' : 'Asisten').': '.$m['content'])
            ->implode("\n");

        if (isset($body['guardrail'])) {
            $prompt = $body['guardrail']."\n".$prompt;
        }

        $started = microtime(true);

        foreach (self::NEOXR_ROUTES as $id => $path) {
            try {
                $upstream = Http::acceptJson()
                    ->timeout(30)
                    ->get("https://api.neoxr.eu{$path}", [
                        'q' => $prompt,
                        'apikey' => $key,
                    ]);

                $data = $upstream->json() ?? [];

                $answer = is_array($data) ? trim((string) ($data['data']['message'] ?? '')) : '';

                if ($upstream->ok() && $data['status'] !== false && $answer !== '') {
                    return response()->json([
                        'reply' => $answer,
                        'provider' => $id,
                        'fallback' => $id !== 'gemini_chat',
                        'latencyMs' => (int) round((microtime(true) - $started) * 1000),
                    ]);
                }
            } catch (\Throwable $e) {
                // provider berikutnya
            }
        }

        return response()->json(['error' => 'Semua provider AI gagal. Coba lagi.'], 502);
    }

    /**
     * Ping health dari browser: satu request server-side tanpa key ke browser.
     */
    public function ping(): JsonResponse
    {
        if (! $this->apiKey()) {
            return response()->json([
                'ok' => false,
                'error' => 'NEOXR_API_KEY belum diatur di server.',
            ], 503);
        }

        $started = microtime(true);

        foreach (self::NEOXR_ROUTES as $id => $path) {
            try {
                $upstream = Http::acceptJson()
                    ->timeout(15)
                    ->get("https://api.neoxr.eu{$path}", [
                        'q' => 'ping',
                        'apikey' => $this->apiKey(),
                    ]);

                $data = $upstream->json() ?? [];
                $answer = is_array($data) ? trim((string) ($data['data']['message'] ?? '')) : '';

                if ($upstream->ok() && $data['status'] !== false) {
                    return response()->json([
                        'ok' => true,
                        'provider' => $id,
                        'httpStatus' => $upstream->status(),
                        'latencyMs' => (int) round((microtime(true) - $started) * 1000),
                        'answer' => $answer !== '' ? mb_substr($answer, 0, 80) : null,
                    ]);
                }
            } catch (\Throwable $e) {
                // coba fallback
            }
        }

        return response()->json([
            'ok' => false,
            'error' => 'Semua provider AI tidak merespons.',
            'latencyMs' => (int) round((microtime(true) - $started) * 1000),
        ], 502);
    }
}