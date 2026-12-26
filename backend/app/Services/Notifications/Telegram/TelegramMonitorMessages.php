<?php

namespace App\Services\Notifications\Telegram;

use App\Models\ConsultationRequest;
use App\Models\Document;
use App\Models\Matter;
use Illuminate\Support\Carbon;

/**
 * Builder pesan Telegram monitoring (HTML). Tidak pernah menyertakan data
 * klien sensitif: hanya referensi, status, dan jam.
 */
class TelegramMonitorMessages
{
    private static function now(): string
    {
        return Carbon::now()->timezone('Asia/Jakarta')->format('d/m/Y H:i').' WIB';
    }

    public static function userRegistered(int $userId, string $email): string
    {
        return TelegramFormatter::card('ROHMAD SYSTEM MONITORING', '👤', [
            ['Aktivitas', 'AKUN BARU TERDAFTAR'],
            ['ID pengguna', (string) $userId],
            ['Email', self::maskEmail($email)],
            ['Peran', 'klien'],
            ['Waktu', self::now()],
        ], 'Buka dashboard admin → Tim & Pengguna.');
    }

    public static function userLoggedIn(int $userId, string $email, bool $isAdmin): string
    {
        return TelegramFormatter::card('ROHMAD SYSTEM MONITORING', $isAdmin ? '🛡️' : '👤', [
            ['Aktivitas', $isAdmin ? 'LOGIN ADMINISTRATOR' : 'LOGIN PENGGUNA'],
            ['ID pengguna', (string) $userId],
            ['Email', self::maskEmail($email)],
            ['Jenis', $isAdmin ? 'Administrator' : 'Pengguna'],
            ['Waktu', self::now()],
        ], 'Login tercatat dalam audit log.');
    }

    public static function loginFailed(string $email, string $ip): string
    {
        return TelegramFormatter::card('ROHMAD SYSTEM MONITORING', '🔒', [
            ['Aktivitas', 'LOGIN GAGAL'],
            ['Email', self::maskEmail($email)],
            ['IP', self::maskIp($ip)],
            ['Waktu', self::now()],
        ], 'Perhatikan bila terjadi berulang (indikasi brute force).');
    }

    public static function accountChanged(int $userId, string $email, string $changedFields): string
    {
        return TelegramFormatter::card('ROHMAD SYSTEM MONITORING', '✏️', [
            ['Aktivitas', 'INFORMASI AKUN DIUBAH'],
            ['ID pengguna', (string) $userId],
            ['Email', self::maskEmail($email)],
            ['Field berubah', $changedFields],
            ['Waktu', self::now()],
        ], 'Tinjau di dashboard admin → Tim & Pengguna.');
    }

    public static function consultationNew(ConsultationRequest $c): string
    {
        return TelegramFormatter::card('ROHMAD SYSTEM MONITORING', '📋', [
            ['Aktivitas', 'KONSULTASI BARU'],
            ['ID Konsultasi', (string) $c->reference],
            ['Saluran', ucfirst((string) $c->contact_channel)],
            ['Status', 'Menunggu Admin', ['baru', 'Menunggu Admin']],
            ['Jadwal', $c->scheduled_at ? $c->scheduled_at->timezone('Asia/Jakarta')->format('d/m/Y H:i').' WIB' : 'Belum ditetapkan'],
            ['Waktu masuk', self::now()],
        ], 'Buka dashboard administrator untuk melihat detail dan menindaklanjuti.');
    }

    public static function consultationStatus(ConsultationRequest $c, string $old, string $new): string
    {
        return TelegramFormatter::card('ROHMAD SYSTEM MONITORING', '🔄', [
            ['Aktivitas', 'STATUS KONSULTASI BERUBAH'],
            ['ID Konsultasi', (string) $c->reference],
            ['Status lama', self::label($old)],
            ['Status baru', self::label($new), [$new, self::label($new)]],
            ['Waktu', self::now()],
        ], 'Perbarui jadwal dan hubungi klien bila diperlukan.');
    }

    public static function matterCreated(Matter $m): string
    {
        return TelegramFormatter::card('ROHMAD SYSTEM MONITORING', '⚖️', [
            ['Aktivitas', 'PERKARA BARU'],
            ['ID Perkara', (string) $m->reference],
            ['Status', 'Baru', ['baru', 'Baru']],
            ['Progress', ((int) $m->progress_percent).'%'],
            ['Waktu', self::now()],
        ], 'Tinjau dan tetapkan advokat di dashboard → Perkara.');
    }

    public static function matterStatus(Matter $m, string $old, string $new, string $nextStep = ''): string
    {
        return TelegramFormatter::card('ROHMAD SYSTEM MONITORING', '🔄', [
            ['Aktivitas', 'STATUS PERKARA BERUBAH'],
            ['ID Perkara', (string) $m->reference],
            ['Status lama', self::label($old)],
            ['Status baru', self::label($new), [$new, self::label($new)]],
            ['Langkah berikutnya', $nextStep !== '' ? $nextStep : '—'],
            ['Waktu', self::now()],
        ], 'Perbarui klien dan langkah berikutnya di dashboard → Perkara.');
    }

    public static function documentUploaded(Document $d): string
    {
        return TelegramFormatter::card('ROHMAD SYSTEM MONITORING', '📎', [
            ['Aktivitas', 'DOKUMEN BARU'],
            ['ID Dokumen', (string) $d->id],
            ['Perkara terkait', $d->matter?->reference ?: '—'],
            ['Jenis file', $d->mime_type ?: '—'],
            ['Ukuran', TelegramFormatter::humanSize((int) $d->size)],
            ['Waktu', self::now()],
        ], 'Dokumen disimpan di storage privat; isi file tidak ditampilkan.');
    }

    public static function systemHealth(array $checks, bool $alert): string
    {
        $rows = [];
        foreach ($checks as $name => $row) {
            $status = (string) ($row['status'] ?? 'unknown');
            $rows[] = [$name, (string) ($row['value'] ?? '—'), [$status, ucfirst($status)]];
        }
        $rows[] = ['Waktu', self::now()];

        return TelegramFormatter::card(
            'ROHMAD SYSTEM MONITORING',
            $alert ? '⚠️' : '✅',
            array_merge([['Aktivitas', $alert ? 'PERINGATAN SISTEM' : 'STATUS SISTEM NORMAL']], $rows),
            $alert ? 'Sistem memerlukan tindakan.' : 'Semua pemeriksaan dalam batas normal.'
        );
    }

    public static function backupDone(bool $success, string $name, ?int $sizeBytes, ?string $error = null): string
    {
        return TelegramFormatter::card('ROHMAD SYSTEM MONITORING', $success ? '💾' : '☠️', [
            ['Aktivitas', $success ? 'BACKUP BERHASIL' : 'BACKUP GAGAL'],
            ['Nama backup', $name],
            ['Status', $success ? 'Selesai' : 'Gagal', [$success ? 'success' : 'failed', $success ? 'Selesai' : 'Gagal']],
            ['Ukuran', $sizeBytes !== null ? TelegramFormatter::humanSize($sizeBytes) : '—'],
            ['Error', $error !== null ? self::short($error, 200) : '—'],
            ['Waktu', self::now()],
        ], $success ? 'Arsip tersimpan. Verifikasi checksum saat diperlukan.' : 'Periksa log dan jalankan ulang backup.');
    }

    // ---------------- helpers ----------------

    private static function label(string $status): string
    {
        return ucfirst(str_replace('-', ' ', $status));
    }

    private static function short(string $text, int $max): string
    {
        return mb_strlen($text) > $max ? mb_substr($text, 0, $max).'…' : $text;
    }

    private static function maskEmail(string $email): string
    {
        $parts = explode('@', $email, 2);
        if (count($parts) !== 2) {
            return '***';
        }
        $local = $parts[0];
        return (strlen($local) > 1 ? $local[0].'***' : '***').'@'.$parts[1];
    }

    private static function maskIp(string $ip): string
    {
        $parts = explode('.', $ip);
        return count($parts) === 4 ? $parts[0].'.'.$parts[1].'.***.***' : '***';
    }
}
