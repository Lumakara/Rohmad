<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;

class GoogleAuthController extends Controller
{
    public function redirectToGoogle()
    {
        // ponytail: tambah state acak untuk mencegah login-CSRF; verifikasi di callback.
        $state = bin2hex(random_bytes(16));
        $request = request();
        $request->session()->put('oauth.google.state', $state);

        return Socialite::driver('google')
            ->stateless()
            ->with(['state' => $state])
            ->redirect()->getTargetUrl();
    }

    public function handleGoogleCallback(Request $request)
    {
        // ponytail: verifikasi state sebelum percakapan dengan Google (anti-CSRF).
        $stored = $request->session()->pull('oauth.google.state');
        if (! $stored || $stored !== $request->input('state')) {
            return redirect(config('app.frontend_url', 'http://localhost:1234') . '/login?error=google_csrf');
        }

        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
        } catch (\Throwable $e) {
            return redirect(config('app.frontend_url', 'http://localhost:1234') . '/login?error=google_gagal');
        }

        $user = User::updateOrCreate(
            ['email' => $googleUser->getEmail()],
            [
                'name' => $googleUser->getName() ?: $googleUser->getNickname() ?: $googleUser->getEmail(),
                'google_id' => $googleUser->getId(),
                'role' => 'klien',
            ]
        );

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'login_google',
            'description' => 'Login Google berhasil',
            'ip_address' => $request->ip(),
        ]);

        Auth::login($user);
        $request->session()->regenerate();

        return redirect($redirect . '/login?google=success');
    }
}
