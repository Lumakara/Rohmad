<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Laravel\Socialite\Facades\Socialite;

class AuthController extends Controller
{
    /** Register baru (SPA, cookie session). */
    public function register(Request $request)
    {
        $data = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
            'role' => 'sometimes|string|in:klien,advokat',
        ])->validated();

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'role' => $data['role'] ?? 'klien',
        ]);

        \Illuminate\Support\Facades\Event::dispatch(new \App\Events\UserRegistered($user));

        auth()->login($user);
        $request->session()->regenerate();

        return response()->json([
            'user' => $user->only('id', 'name', 'email', 'role'),
        ], 201);
    }

    /** Login email/password (SPA cookie). */
    public function login(Request $request)
    {
        $credentials = Validator::make($request->all(), [
            'email' => 'required|email',
            'password' => 'required|string',
        ])->validated();

        if (!auth()->attempt($credentials)) {
            \Illuminate\Support\Facades\Event::dispatch(new \App\Events\LoginFailed($credentials['email'], $request->ip()));
            return response()->json(['message' => 'Email atau password salah.'], 401);
        }

        \Illuminate\Support\Facades\Event::dispatch(new \App\Events\UserLoggedIn(auth()->user(), $request->ip()));

        $request->session()->regenerate();

        return response()->json([
            'user' => auth()->user()->only('id', 'name', 'email', 'role'),
        ]);
    }

    /** Logout (hapus session + token). */
    public function logout(Request $request)
    {
        $request->user()?->tokens()->delete();
        // ponytail: guard aktif bisa sanctum (RequestGuard tanpa logout) → paksa web guard.
        // Upgrade: panggil $request->session()->invalidate() saja bila route bukan auth:sanctum.
        \Illuminate\Support\Facades\Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => 'Logout berhasil.']);
    }

    /** Data user yang sedang login (untuk cek sesi setelah refresh). */
    public function me(Request $request)
    {
        return response()->json([
            'user' => auth()->user()?->only('id', 'name', 'email', 'role'),
        ]);
    }

    /** Mulai reset password (email via log mailer — konfigurasi SMTP manual). */
    public function forgotPassword(Request $request)
    {
        $request->validate(['email' => 'required|email']);

        $user = User::where('email', $request->email)->first();
        if ($user) {
            $token = bin2hex(random_bytes(32));
            \Illuminate\Support\Facades\Cache::put(
                'password_reset_' . $user->email,
                $token,
                now()->addMinutes(60)
            );
            // ponytail: MAIL_MAILER=log masih aktif; token TIDAK ditulis ke log (secret exposure).
            // Untuk pengiriman nyata, konfigurasi SMTP di .env (MAIL_MAILER=smtp) dan ganti baris ini
            // dengan Mail::send(new PasswordResetMail($user, $token)).
            \Illuminate\Support\Facades\Log::info("Password reset requested for {$user->email} (token not logged).");
        }

        return response()->json(['message' => 'Jika email terdaftar, link reset akan dikirim.']);
    }

    /** Konfirmasi reset password. */
    public function resetPassword(Request $request)
    {
        $data = Validator::make($request->all(), [
            'email' => 'required|email',
            'token' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ])->validated();

        $stored = \Illuminate\Support\Facades\Cache::get('password_reset_' . $data['email']);
        if (!$stored || $stored !== $data['token']) {
            return response()->json(['message' => 'Token reset tidak valid atau kadaluarsa.'], 400);
        }

        $user = User::where('email', $data['email'])->firstOrFail();
        $user->password = Hash::make($data['password']);
        $user->save();

        \Illuminate\Support\Facades\Cache::forget('password_reset_' . $data['email']);

        return response()->json(['message' => 'Password berhasil diubah.']);
    }

    /** Redirect ke Google OAuth (Socialite). Butuh GOOGLE_CLIENT_ID/SECRET di .env. */
    public function redirectToGoogle()
    {
        // ponytail: state acak anti-CSRF; verifikasi di callback. PKCE tidak diaktifkan (Socialite stateless).
        $state = bin2hex(random_bytes(16));
        $request = request();
        $request->session()->put('oauth.google.state', $state);

        return Socialite::driver('google')
            ->stateless()
            ->with(['state' => $state])
            ->redirect();
    }

    /** Callback Google OAuth. Buat user baru jika belum ada, login session. */
    public function handleGoogleCallback(Request $request)
    {
        // ponytail: verifikasi state sebelum login (anti-CSRF).
        $stored = $request->session()->pull('oauth.google.state');
        if (! $stored || $stored !== $request->input('state')) {
            return redirect(config('app.frontend_url', 'http://localhost:1234') . '/login?error=google_csrf');
        }

        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
        } catch (\Exception $e) {
            return redirect(config('app.frontend_url', 'http://localhost:1234') . '/login?error=google_gagal');
        }

        $email = $googleUser->getEmail();
        $user = User::firstOrNew(['email' => $email]);
        $user->google_id = $googleUser->getId();
        $user->name = $googleUser->getName() ?: $googleUser->getNickname() ?: $email;
        if (! $user->exists) {
            $user->password = Hash::make(\Illuminate\Support\Str::random(24));
            $user->role = 'klien';
        }
        $user->save();

        auth()->login($user, true);
        $request->session()->regenerate();

        return redirect(config('app.frontend_url', 'http://localhost:1234') . '/profil');
    }
}
