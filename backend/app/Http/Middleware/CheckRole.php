<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    /**
     * Izinkan akses hanya untuk role yang terdaftar.
     * Contoh: CheckRole:super-admin,admin-layanan
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user('sanctum');

        if (!$user || !in_array($user->role, $roles, true)) {
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Anda tidak berhak mengakses halaman ini.'], 403);
            }
            return redirect('/login')->with('error', 'Anda tidak berhak mengakses halaman ini.');
        }

        return $next($request);
    }
}
