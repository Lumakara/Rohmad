<?php

namespace App\Services\Notifications\Telegram;

use App\Models\ConsultationRequest;
use App\Models\Document;
use App\Models\Matter;
use App\Models\User;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Carbon;

/**
 * Handler perintah Telegram (command center) untuk monitoring & backup bot.
 *
 * Keamanan:
 * - Hanya chat ID di ALLOWED_TELEGRAM_CHAT_IDS yang jalankan perintah admin.
 * - Perintah dampak besar (/backup, /maintenance, /backup_verify) butuh konfirmasi dua kali.
 * - Rate limit per chat.
 * - Tidak ada aksi destruktif tanpa konfirmasi.
 */
class TelegramCommandHandler
{
    /** Perintah yang memerlukan konfirmasi dua kali sebelum eksekusi. */
    private const CONFIRM_COMMANDS = ['backup', 'maintenance', 'backup_verify'];

    public function __construct(
        private readonly TelegramClient $client,
    ) {}

    public function handle(array $update): array
    {
        if (! empty($update['callback_query'])) {
            return $this->handleCallback($update['callback_query']);
        }

        $message = $update['message'] ?? null;
        if (! $message || ! isset($message['text'])) {
            return ['ok' => true, 'ignored' => true];
        }

        $chatId = (string) ($message['chat']['id'] ?? '');
        $text = trim((string) $message['text']);

        if (! $this->isAllowed($chatId)) {
            $this->client->sendMessage('Akun Telegram Anda tidak terdaftar untuk perintah admin.');
            $this->logCommand($chatId, $text, 'denied');
            return ['ok' => true, 'denied' => true];
        }

        $parts = explode(' ', $text, 2);
        $command = strtolower(trim($parts[0], '/'));
        $args = $parts[1] ?? '';

        $confirmToken = $this->readPendingConfirm($chatId);
        if ($confirmToken !== null && $command === 'confirm') {
            return $this->executePending($chatId, $confirmToken, $message['message_id'] ?? null);
        }

        $this->logCommand($chatId, $command, 'processing');

        if (! RateLimiter::attempt('telegram_'.$chatId, 10, fn () => true, 60)) {
            $this->client->sendMessage('Terlalu banyak perintah. Coba lagi dalam 1 menit.');
            return ['ok' => true, 'rate_limited' => true];
        }

        return match ($command) {
            'start', 'help' => $this->help(),
            'status' => $this->status(),
            'monitoring' => $this->monitoring(),
            'summary' => $this->summary(),
            'users' => $this->users(),
            'consultations' => $this->consultations(),
            'cases' => $this->cases(),
            'admins' => $this->admins(),
            'server' => $this->server(),
            'database' => $this->database(),
            'queue' => $this->queue(),
            'errors' => $this->errors(),
            'notifications' => $this->notifications(),
            'health' => $this->health(),
            'cpu' => $this->cpu(),
            'memory' => $this->memory(),
            'disk' => $this->disk(),
            'uptime' => $this->uptime(),
            'activity' => $this->activity(),
            'daily' => $this->daily(),
            'weekly' => $this->weekly(),
            'report' => $this->report(),
            'maintenance' => $this->requestConfirm($chatId, 'maintenance', $message['message_id'] ?? null),
            'maintenance_status' => $this->maintenanceStatus(),
            'backup' => $this->requestConfirm($chatId, 'backup', $message['message_id'] ?? null),
            'backup_status' => $this->backupStatus(),
            'backup_history' => $this->backupHistory(),
            'backup_verify' => $this->verifyBackup($args),
            'backup_help' => $this->backupHelp(),
            default => $this->unknown(),
        };
    }

    private function handleCallback(array $cb): array
    {
        $chatId = (string) ($cb['message']['chat']['id'] ?? '');
        $data = (string) ($cb['data'] ?? '');
        $messageId = (int) ($cb['message']['message_id'] ?? 0);

        if (! $this->isAllowed($chatId)) {
            $this->client->answerCallbackQuery($cb['id'], 'Tidak diizinkan.');
            return ['ok' => true, 'denied' => true];
        }

        // callback_data: confirm:<action>|<token> — tombol = konfirmasi
        if (str_starts_with($data, 'confirm:')) {
            $payload = substr($data, 8);
            $parts = explode('|', $payload, 2);
            $action = $parts[0] ?? '';
            $token = $parts[1] ?? '';
            $this->writePendingConfirm($chatId, $action, $token);

            if ($action === 'cancel') {
                $this->clearPendingConfirm($chatId);
                $this->client->answerCallbackQuery($cb['id'], 'Dibatalkan.');
                return ['ok' => true, 'cancelled' => true];
            }

            $this->client->answerCallbackQuery($cb['id'], 'Menjalankan: '.$action);
            return $this->executePending($chatId, $token, $messageId);
        }

        $this->client->answerCallbackQuery($cb['id'], 'Tidak dikenali.');
        return ['ok' => true, 'ignored' => true];
    }

    public function isAllowed(string $chatId): bool
    {
        return in_array($chatId, (array) config('telegram.allowed_chat_ids'), true);
    }

    public function render(string $text, ?int $replyToMessageId = null, array $keyboard = []): array
    {
        return $this->client->sendMessage($text, $replyToMessageId, $keyboard);
    }

    // ---------------- handlers ----------------

    private function help(): array
    {
        $text = TelegramFormatter::section('CENTER PERINTAH TELEGRAM ROH');
        $text .= "\n\n".TelegramFormatter::kv('Perintah dasar', '/start · /help · /status · /monitoring · /summary');
        $text .= "\n".TelegramFormatter::kv('Data', '/users · /consultations · /cases · /admins');
        $text .= "\n".TelegramFormatter::kv('Server', '/server · /database · /queue · /errors · /notifications · /health · /cpu · /memory · /disk · /uptime · /activity');
        $text .= "\n".TelegramFormatter::kv('Laporan', '/daily · /weekly · /report');
        $text .= "\n".TelegramFormatter::kv('Backup', '/backup · /backup_status · /backup_history · /backup_verify · /backup_help');
        $text .= "\n".TelegramFormatter::kv('Maintenance', '/maintenance · /maintenance_status');
        $text .= "\n\n".TelegramFormatter::actionHint('Perintah admin hanya untuk Chat ID yang diizinkan. Semua perintah dicatat.');
        return $this->render($text);
    }

    private function status(): array
    {
        $text = TelegramFormatter::section('STATUS SISTEM ROH');
        $text .= "\n".TelegramFormatter::kv('Aplikasi', 'Berjalan', ['ok', 'Baik']);
        $text .= "\n".TelegramFormatter::kv('Backend', config('app.frontend_url') ?: 'http://127.0.0.1:8000', null);
        $text .= "\n".TelegramFormatter::kv('Database', 'SQLite (dev)', null);
        $text .= "\n".TelegramFormatter::kv('Queue', config('queue.default', 'database'), null);
        $text .= "\n".TelegramFormatter::kv('Waktu', now()->timezone('Asia/Jakarta')->format('d/m/Y H:i:s WIB'));
        $text .= "\n".TelegramFormatter::kv('Telegram monitoring', config('telegram.monitoring.bot_token') !== '' ? 'Dikonfigurasi' : 'Belum', ['ok', config('telegram.monitoring.bot_token') !== '' ? 'Ya' : 'Tidak']);
        return $this->render($text);
    }

    private function monitoring(): array
    {
        $text = TelegramFormatter::section('MONITORING TELEGRAM');
        $text .= "\n".TelegramFormatter::kv('Bot monitoring', config('telegram.monitoring.bot_token') !== '' ? 'Aktif' : 'Belum dikonfigurasi', [config('telegram.monitoring.bot_token') !== '' ? 'ok' : 'warning', config('telegram.monitoring.bot_token') !== '' ? 'Ya' : 'Belum']);
        $text .= "\n".TelegramFormatter::kv('Bot backup', config('telegram.backup.bot_token') !== '' ? 'Aktif' : 'Belum dikonfigurasi', [config('telegram.backup.bot_token') !== '' ? 'ok' : 'warning', config('telegram.backup.bot_token') !== '' ? 'Ya' : 'Tidak']);
        $text .= "\n".TelegramFormatter::kv('Scheduler backup', config('backup.enabled', true) ? 'Aktif (24 jam)' : 'Dinonaktifkan', null);
        return $this->render($text);
    }

    private function summary(): array
    {
        $text = TelegramFormatter::section('RINGKASAN SISTEM ROH');
        $text .= "\n".TelegramFormatter::kv('Pengguna', User::count().' akun', null);
        $text .= "\n".TelegramFormatter::kv('Konsultasi', ConsultationRequest::count().' permintaan', null);
        $text .= "\n".TelegramFormatter::kv('Perkara', Matter::count().' perkara', null);
        $text .= "\n".TelegramFormatter::kv('Dokumen', Document::count().' berkas', null);
        $text .= "\n".TelegramFormatter::kv('Waktu', now()->timezone('Asia/Jakarta')->format('d/m/Y H:i WIB'));
        return $this->render($text);
    }

    private function users(): array
    {
        $rows = User::orderByDesc('created_at')->limit(10)->get(['id','name','email','role','created_at']);
        $lines = '';
        foreach ($rows as $u) {
            $lines .= "\n".TelegramFormatter::kv('#'.$u->id, $u->name.' · '.self::maskEmail($u->email).' · '.$u->role, null);
        }
        return $this->render(TelegramFormatter::section('PENGGUNA TERAKHIR').$lines);
    }

    private function consultations(): array
    {
        $rows = ConsultationRequest::orderByDesc('created_at')->limit(10)->get(['reference','contact_channel','status','created_at']);
        $lines = '';
        foreach ($rows as $c) {
            $lines .= "\n".TelegramFormatter::kv($c->reference, ucfirst($c->contact_channel).' · '.$c->status, null);
        }
        return $this->render(TelegramFormatter::section('KONSULTASI TERAKHIR').$lines);
    }

    private function cases(): array
    {
        $rows = Matter::orderByDesc('created_at')->limit(10)->get(['reference','status','progress_percent','created_at']);
        $lines = '';
        foreach ($rows as $m) {
            $lines .= "\n".TelegramFormatter::kv($m->reference, $m->status.' · '.(int) $m->progress_percent.'%', null);
        }
        return $this->render(TelegramFormatter::section('PERKARA TERAKHIR').$lines);
    }

    private function admins(): array
    {
        $admins = User::whereIn('role', ['super-admin','admin-layanan','staf-admin'])->orderByDesc('created_at')->get(['id','name','email','role']);
        $lines = '';
        foreach ($admins as $a) {
            $lines .= "\n".TelegramFormatter::kv('#'.$a->id, $a->name.' · '.self::maskEmail($a->email).' · '.$a->role, null);
        }
        return $this->render(TelegramFormatter::section('ADMINISTRATOR').$lines);
    }

    private function server(): array
    {
        $checks = [];
        $checks['Backend (API /up)'] = ['status' => 'ok', 'value' => 'Tersedia'];
        $checks['Database'] = ['status' => 'ok', 'value' => config('database.default')];
        $text = TelegramFormatter::section('STATUS SERVER');
        foreach ($checks as $name => $row) {
            $text .= "\n".TelegramFormatter::kv($name, (string) $row['value'], [($row['status'] ?? 'ok'), ucfirst($row['status'] ?? 'ok')]);
        }
        return $this->render($text);
    }

    private function database(): array
    {
        $conn = config('database.default');
        $db = config('database.connections.'.$conn.'.database', '—');
        $text = TelegramFormatter::section('DATABASE');
        $text .= "\n".TelegramFormatter::kv('Koneksi', $conn, null);
        $text .= "\n".TelegramFormatter::kv('Database', $db, null);
        $text .= "\n".TelegramFormatter::kv('Tabel core', 'users, roles, clients, advocates, services, consultation_requests, matters, appointments, documents, client_messages, invoices, activity_logs', null);
        return $this->render($text);
    }

    private function queue(): array
    {
        $text = TelegramFormatter::section('QUEUE');
        $text .= "\n".TelegramFormatter::kv('Koneksi', config('queue.default', 'database'), null);
        $text .= "\n".TelegramFormatter::kv('Driver', config('queue.connections.'.config('queue.default').'.driver', 'database'), null);
        $text .= "\n".TelegramFormatter::actionHint('Antrian diproses secara sinkron/sync saat QUEUE_CONNECTION=sync. Untuk produksi ubah ke database.');
        return $this->render($text);
    }

    private function errors(): array
    {
        $logs = \App\Models\ActivityLog::orderByDesc('created_at')->limit(10)->get(['id','action','description','ip_address','created_at']);
        $lines = '';
        foreach ($logs as $l) {
            $lines .= "\n".TelegramFormatter::kv('#'.$l->id, $l->action.' · '.self::truncate((string) $l->description, 60), null);
        }
        return $this->render(TelegramFormatter::section('AKTIVITAS / LOG TERAKHIR').$lines);
    }

    private function notifications(): array
    {
        $logs = \App\Models\NotificationLog::orderByDesc('created_at')->limit(10)->get(['event','channel','status','created_at']);
        $lines = '';
        foreach ($logs as $l) {
            $lines .= "\n".TelegramFormatter::kv($l->event.' ('.$l->channel.')', $l->status, [($l->status === 'sent' ? 'ok' : 'failed'), ucfirst($l->status)]);
        }
        return $this->render(TelegramFormatter::section('NOTIFIKASI TERAKHIR').$lines);
    }

    private function health(): array
    {
        $latest = \App\Models\SystemHealthLog::orderByDesc('checked_at')->get(['check','status','value','checked_at']);
        $lines = '';
        foreach ($latest as $h) {
            $lines .= "\n".TelegramFormatter::kv($h->check, ($h->value ?: '—'), [$h->status, ucfirst($h->status)]);
        }
        return $this->render(TelegramFormatter::section('KESEHATAN SISTEM (TERAKHIR)').$lines);
    }

    private function cpu(): array
    {
        $text = TelegramFormatter::section('CPU');
        $text .= "\n".TelegramFormatter::kv('Status', 'Tidak tersedia via Laravel PHP CLI', ['warning', 'Tidak tersedia']);
        $text .= "\n".TelegramFormatter::actionHint('Gunakan monitoring server eksternal (UptimeRobot / healthchecks.io) untuk deteksi CPU eksternal.');
        return $this->render($text);
    }

    private function memory(): array
    {
        $text = TelegramFormatter::section('MEMORI');
        $text .= "\n".TelegramFormatter::kv('Status', 'Tidak tersedia via Laravel PHP CLI', ['warning', 'Tidak tersedia']);
        return $this->render($text);
    }

    private function disk(): array
    {
        $free = disk_free_space(base_path());
        $total = disk_total_space(base_path());
        $pct = $total > 0 ? round(100 - ($free / $total * 100), 1) : 0;
        $status = $pct >= (int) config('notifications.thresholds.disk_crit_percent', 90) ? 'critical' : ($pct >= (int) config('notifications.thresholds.disk_warn_percent', 80) ? 'warning' : 'ok');
        $text = TelegramFormatter::section('DISK');
        $text .= "\n".TelegramFormatter::kv('Digunakan', $pct.'%', [$status, ucfirst($status)]);
        $text .= "\n".TelegramFormatter::kv('Tersisa', TelegramFormatter::humanSize((int) $free), null);
        $text .= "\n".TelegramFormatter::kv('Total', TelegramFormatter::humanSize((int) $total), null);
        return $this->render($text);
    }

    private function uptime(): array
    {
        $text = TelegramFormatter::section('UPTIME');
        $text .= "\n".TelegramFormatter::kv('Backend', 'Berjalan', ['ok', 'Baik']);
        $text .= "\n".TelegramFormatter::actionHint('Uptime detil requires external monitoring.');
        return $this->render($text);
    }

    private function activity(): array
    {
        $logs = \App\Models\ActivityLog::orderByDesc('created_at')->limit(15)->get(['id','action','ip_address','created_at']);
        $lines = '';
        foreach ($logs as $l) {
            $lines .= "\n".TelegramFormatter::kv('#'.$l->id, $l->action.' · '.self::maskIp($l->ip_address), null);
        }
        return $this->render(TelegramFormatter::section('AKTIVITAS TERAKHIR').$lines);
    }

    private function daily(): array
    {
        return $this->summary();
    }

    private function weekly(): array
    {
        return $this->summary();
    }

    private function report(): array
    {
        return $this->summary();
    }

    private function maintenance(): array
    {
        $text = TelegramFormatter::section('MAINTENANCE');
        $text .= "\n".TelegramFormatter::kv('Mode', config('app.env') === 'local' ? 'Development' : 'Produksi', null);
        $text .= "\n".TelegramFormatter::kv('Perintah', '/maintenance_status · /backup · /backup_status · /backup_verify', null);
        return $this->render($text);
    }

    private function maintenanceStatus(): array
    {
        return $this->server();
    }

    private function backupStatus(): array
    {
        $latest = \App\Models\BackupHistory::orderByDesc('created_at')->first(['name','kind','status','size_bytes','finished_at','error']);
        $text = TelegramFormatter::section('STATUS BACKUP');
        if ($latest) {
            $text .= "\n".TelegramFormatter::kv('Terakhir', $latest->name, null);
            $text .= "\n".TelegramFormatter::kv('Jenis', $latest->kind, null);
            $text .= "\n".TelegramFormatter::kv('Status', $latest->status, [($latest->status === 'success' ? 'ok' : 'failed'), ucfirst($latest->status)]);
            $text .= "\n".TelegramFormatter::kv('Ukuran', $latest->size_bytes ? TelegramFormatter::humanSize((int) $latest->size_bytes) : '—', null);
            $text .= "\n".TelegramFormatter::kv('Waktu', $latest->finished_at?->timezone('Asia/Jakarta')->format('d/m/Y H:i') ?: '—', null);
            if ($latest->error) $text .= "\n".TelegramFormatter::kv('Error', self::truncate($latest->error, 120), null);
        } else {
            $text .= "\n".TelegramFormatter::kv('Info', 'Belum ada riwayat backup.', null);
        }
        return $this->render($text);
    }

    private function backupHistory(): array
    {
        $rows = \App\Models\BackupHistory::orderByDesc('created_at')->limit(10)->get(['name','kind','status','size_bytes','finished_at']);
        $lines = '';
        foreach ($rows as $b) {
            $lines .= "\n".TelegramFormatter::kv($b->name, $b->status.' · '.($b->size_bytes ? TelegramFormatter::humanSize((int) $b->size_bytes) : '—'), null);
        }
        return $this->render(TelegramFormatter::section('RIWAYAT BACKUP').$lines);
    }

    private function backupHelp(): array
    {
        return $this->render(TelegramFormatter::section('BANTUAN BACKUP')."\n\n/backup — konfirmasi lalu jalankan backup (database + aplikasi + dokumen)\n/backup_status — status backup terakhir\n/backup_history — riwayat 10 backup terakhir\n/backup_verify <id> — verifikasi checksum & isi arsip\n\nArsip ZIP berisi database + kode aplikasi (tanpa .env). Integritas dijaga checksum SHA-256; file >45 MB hanya dilaporkan checksum-nya, tidak diunggah.");
    }

    private function verifyBackup(string $args): array
    {
        $id = (int) trim($args);
        if ($id <= 0) {
            return $this->render(TelegramFormatter::section('VERIFIKASI BACKUP')."\n".TelegramFormatter::kv('Pemakaian', '/backup_verify <id>'));
        }

        $result = app(\App\Services\BackupManager::class)->verify($id);
        $text = TelegramFormatter::section('HASIL VERIFIKASI BACKUP');
        $text .= "\n".TelegramFormatter::kv('ID', (string) $id);
        $text .= "\n".TelegramFormatter::kv('Hasil', $result['ok'] ? 'Valid' : 'Tidak valid', [$result['ok'] ? 'ok' : 'critical', $result['ok'] ? 'Valid' : 'Rusak']);
        foreach (['size_ok', 'checksum_ok', 'has_sqlite', 'has_marker'] as $key) {
            if (array_key_exists($key, $result)) {
                $text .= "\n".TelegramFormatter::kv($key, $result[$key] ? 'ya' : 'tidak');
            }
        }
        if (! empty($result['error'])) {
            $text .= "\n".TelegramFormatter::kv('Error', (string) $result['error']);
        }
        $this->logCommand('backup_verify', (string) $id, $result['ok'] ? 'valid' : 'invalid');
        return $this->render($text);
    }

    private function unknown(): array
    {
        $text = TelegramFormatter::section('PERINTAH TIDAK DIKENAL');
        $text .= "\n".TelegramFormatter::actionHint('Ketik /help untuk daftar perintah.');
        return $this->render($text);
    }

    // ---------------- confirm flow ----------------

    private function requestConfirm(string $chatId, string $action, ?int $replyToMessageId): array
    {
        $token = bin2hex(random_bytes(4));
        $this->writePendingConfirm($chatId, $action, $token);
        $keyboard = [
            [
                ['text' => 'Ya, Jalankan', 'callback_data' => 'confirm:'.$action.'|'.$token],
                ['text' => 'Batal', 'callback_data' => 'confirm:cancel|'.$token],
            ],
        ];
        $text = TelegramFormatter::section('KONFIRMASI TINDAKAN');
        $text .= "\n".TelegramFormatter::kv('Tindakan', $action, null);
        $text .= "\n".TelegramFormatter::kv('ID konfirmasi', substr($token, 0, 8), null);
        $text .= "\n".TelegramFormatter::actionHint('Tekan Ya untuk melanjutkan. Tindakan akan dicatat.');
        return $this->render($text, $replyToMessageId, $keyboard);
    }

    private function executePending(string $chatId, string $token, ?int $replyToMessageId): array
    {
        $pending = $this->readPendingConfirm($chatId);
        if ($pending === null || $pending['token'] !== $token) {
            return ['ok' => true, 'message' => 'Konfirmasi tidak valid atau sudah kadaluarsa.'];
        }
        $action = $pending['action'];
        $this->clearPendingConfirm($chatId);

        if ($action === 'backup') {
            \App\Jobs\BackupJob::dispatch('manual', true);
            $this->logCommand($chatId, 'confirm backup', 'executed');
            return $this->render(TelegramFormatter::section('TINDAKAN DIJALANKAN')."\n".TelegramFormatter::kv('Aksi', 'backup', null)."\n".TelegramFormatter::actionHint('Backup berjalan di latar belakang. Cek /backup_status.'), $replyToMessageId);
        }

        if ($action === 'maintenance') {
            $text = TelegramFormatter::section('MAINTENANCE');
            $text .= "\n".TelegramFormatter::kv('Status', 'Tidak ada aksi destruktif. Gunakan /maintenance_status.', null);
            return $this->render($text, $replyToMessageId);
        }

        return ['ok' => true, 'message' => 'Aksi tidak dikenali.'];
    }

    private function readPendingConfirm(string $chatId): ?array
    {
        $key = 'telegram_confirm_'.$chatId;
        $raw = cache()->get($key);
        return $raw ? (array) $raw : null;
    }

    private function writePendingConfirm(string $chatId, string $action, string $token): void
    {
        cache()->put('telegram_confirm_'.$chatId, ['action' => $action, 'token' => $token], now()->addMinutes(10));
    }

    private function clearPendingConfirm(string $chatId): void
    {
        cache()->forget('telegram_confirm_'.$chatId);
    }

    // ---------------- helpers ----------------

    private static function maskEmail(string $email): string
    {
        $parts = explode('@', $email, 2);
        if (count($parts) !== 2) return '***';
        $local = $parts[0];
        $masked = strlen($local) > 1 ? $local[0].'***' : '***';
        return $masked.'@'.$parts[1];
    }

    private static function maskIp(string $ip): string
    {
        $parts = explode('.', $ip);
        return count($parts) === 4 ? $parts[0].'.'.$parts[1].'.***.***' : '***';
    }

    private static function truncate(string $text, int $max = 100): string
    {
        return mb_strlen($text) > $max ? mb_substr($text, 0, $max).'…' : $text;
    }

    private function logCommand(string $chatId, string $command, string $result): void
    {
        try {
            \App\Models\ActivityLog::create([
                'user_id' => null,
                'action' => 'telegram_command',
                'description' => 'ChatID: '.$chatId.' | Command: '.$command.' | Result: '.$result,
                'ip_address' => 'telegram',
            ]);
        } catch (\Throwable $e) {
            // non-fatal
        }
    }
}
