<?php

namespace App\Http\Controllers;

use App\Jobs\BackupJob;
use App\Models\BackupHistory;
use App\Services\BackupManager;
use Illuminate\Http\Request;

/**
 * API backup untuk dashboard admin (bukan bot).
 * Semua route dibungkus middleware role:super-admin (lihat routes/api.php).
 */
class BackupController extends Controller
{
    /** GET /api/admin/backups */
    public function index()
    {
        return response()->json([
            'data' => BackupHistory::orderByDesc('created_at')
                ->limit(50)
                ->get()
                ->map(fn ($b) => [
                    'id' => $b->id,
                    'name' => $b->name,
                    'kind' => $b->kind,
                    'status' => $b->status,
                    'sizeBytes' => $b->size_bytes,
                    'checksum' => $b->checksum,
                    'encrypted' => $b->encrypted,
                    'startedAt' => $b->started_at?->toIso8601String(),
                    'finishedAt' => $b->finished_at?->toIso8601String(),
                    'error' => $b->error,
                ]),
        ]);
    }

    /** POST /api/admin/backups — jalankan backup manual (queue). */
    public function store(Request $request)
    {
        $upload = (bool) $request->boolean('upload_to_telegram', false);
        BackupJob::dispatch('manual', $upload);

        return response()->json(['message' => 'Backup dijadwalkan. Pantau status lewat daftar backup.'], 202);
    }

    /** GET /api/admin/backups/{id} */
    public function show(BackupHistory $backup)
    {
        return response()->json([
            'id' => $backup->id,
            'name' => $backup->name,
            'kind' => $backup->kind,
            'status' => $backup->status,
            'sizeBytes' => $backup->size_bytes,
            'checksum' => $backup->checksum,
            'encrypted' => $backup->encrypted,
            'sources' => $backup->sources,
            'startedAt' => $backup->started_at?->toIso8601String(),
            'finishedAt' => $backup->finished_at?->toIso8601String(),
            'error' => $backup->error,
        ]);
    }

    /** POST /api/admin/backups/{id}/verify */
    public function verify(BackupHistory $backup, BackupManager $manager)
    {
        $result = $manager->verify($backup->id);
        return response()->json($result, $result['ok'] ? 200 : 422);
    }

    /**
     * POST /api/admin/backups/{id}/restore
     * Berbahaya: menimpa database. Wajib body { "confirm": true }.
     */
    public function restore(BackupHistory $backup, Request $request, BackupManager $manager)
    {
        $request->validate(['confirm' => ['required', 'accepted']]);

        $result = $manager->restore($backup->id, overwrite: true);
        return response()->json($result, $result['ok'] ? 200 : 422);
    }
}
