<?php

namespace App\Services\Notifications\Telegram;

/**
 * Formatter pesan Telegram (HTML parse mode).
 *
 * Desain ringkas: separator ━, badge emoji, label▪. Semua nilai di-escape
 * supaya input pengguna tidak bisa merusak HTML Telegram.
 */
class TelegramFormatter
{
    public static function title(string $text): string
    {
        return '<b>'.self::escape($text).'</b>';
    }

    public static function section(string $text): string
    {
        return '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'."\n"
            .self::title($text)."\n"
            .'━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
    }

    public static function kv(string $label, string $value, ?array $badge = null): string
    {
        $line = '▪ <b>'.self::escape($label).':</b> '.self::escape($value);
        if ($badge !== null) {
            $line .= "\n   ".self::badge((string) $badge[0], (string) $badge[1]);
        }
        return $line;
    }

    public static function badge(string $status, string $label): string
    {
        $map = [
            'ok' => '✅', 'warning' => '⚠️', 'critical' => '🔴', 'unknown' => '❔',
            'sent' => '✅', 'pending' => '⏳', 'failed' => '❌', 'skipped' => '⏭️', 'running' => '⏳',
            'baru' => '🆕', 'menunggu-konfirmasi' => '⏳', 'terjadwal' => '📅', 'selesai' => '✅',
            'dibatalkan' => '❌', 'dalam-penanganan' => '🔧', 'menunggu-informasi' => '❓',
            'success' => '✅', 'verified' => '🛡️', 'corrupted' => '💥',
        ];
        return ($map[strtolower($status)] ?? '•').' '.self::escape($label);
    }

    public static function actionHint(string $text): string
    {
        return '<i>'.self::escape($text).'</i>';
    }

    public static function card(
        string $header,
        string $icon,
        array $rows,
        string $actionText = '',
    ): string {
        $out = self::title($icon.' '.$header)."\n".'━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
        foreach ($rows as $row) {
            $out .= "\n".self::kv((string) $row[0], (string) $row[1], $row[2] ?? null);
        }
        if ($actionText !== '') {
            $out .= "\n\n".self::actionHint($actionText);
        }
        return $out;
    }

    public static function escape(string $text): string
    {
        return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    public static function humanSize(int $bytes): string
    {
        if ($bytes < 1024) {
            return $bytes.' B';
        }
        $units = ['KB', 'MB', 'GB', 'TB'];
        $value = (float) $bytes;
        $i = 0;
        while ($value >= 1024 && $i < count($units) - 1) {
            $value /= 1024;
            $i++;
        }
        return round($value, 1).' '.$units[$i];
    }
}
