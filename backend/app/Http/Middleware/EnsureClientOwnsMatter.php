<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureClientOwnsMatter
{
    /** Klien hanya boleh mengakses matter miliknya sendiri. */
    public function handle(Request $request, Closure $next): Response
    {
        $user = auth()->user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized.'], 401);
        }

        if ($user->isAdmin() || $user->isAdvocate()) {
            return $next($request);
        }

        $matterId = $request->route('matter') ?? $request->input('matter_id');
        if (!$matterId) {
            return response()->json(['message' => 'Matter tidak ditemukan.'], 404);
        }

        \App\Models\Matter::where('id', $matterId)
            ->whereHas('client.user', fn($q) => $q->where('id', $user->id))
            ->firstOrFail();

        return $next($request);
    }
}
