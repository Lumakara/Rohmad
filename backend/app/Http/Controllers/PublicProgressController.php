<?php

namespace App\Http\Controllers;

use App\Models\Matter;

class PublicProgressController extends Controller
{
    /**
     * Ringkasan progres perkara untuk publik (tanpa autentikasi).
     * Hanya field non-sensitif: tanpa id klien, advokat, atau catatan internal.
     */
    public function index(): \Illuminate\Http\JsonResponse
    {
        $rows = Matter::query()
            ->orderByDesc('last_update')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Matter $m) => [
                'reference' => $m->reference,
                'status' => $m->status,
                'progressPercent' => (int) ($m->progress_percent ?? 0),
                'nextStep' => $m->next_step ?? '',
                'lastUpdate' => $m->last_update,
            ]);

        return response()->json([
            'data' => $rows,
            'total' => $rows->count(),
            'generatedAt' => now()->toIso8601String(),
        ]);
    }
}
