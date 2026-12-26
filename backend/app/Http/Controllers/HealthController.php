<?php

namespace App\Http\Controllers;

use App\Services\SystemHealthService;
use Illuminate\Http\Request;

/**
 * Health endpoint publik (untuk UptimeRobot/healthchecks.io) dan
 * endpoint admin untuk detail + riwayat.
 */
class HealthController extends Controller
{
    /** GET /api/health — publik, ringan. */
    public function show()
    {
        try {
            \Illuminate\Support\Facades\DB::connection()->getPdo();
            $db = 'ok';
        } catch (\Throwable $e) {
            $db = 'down';
        }

        return response()->json([
            'status' => $db === 'ok' ? 'ok' : 'down',
            'database' => $db,
            'time' => now()->toIso8601String(),
        ], $db === 'ok' ? 200 : 503);
    }

    /** GET /api/admin/health — auth admin: jalankan pemeriksaan penuh. */
    public function runFull(SystemHealthService $service)
    {
        return response()->json($service->run());
    }

    /** GET /api/admin/health/logs — riwayat pemeriksaan. */
    public function logs(Request $request)
    {
        $limit = min((int) $request->query('limit', 100), 500);
        $logs = \App\Models\SystemHealthLog::orderByDesc('checked_at')->limit($limit)->get();

        return response()->json(['data' => $logs]);
    }
}
