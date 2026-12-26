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
        // state=redirect_to disimpan middleware/socialite; callback memakai state ini.
        return Socialite::driver('google')
            ->with(['state' => urlencode(request()->input('redirect_to', config('app.frontend_url')))])
            ->redirect()->getTargetUrl();
    }

    public function handleGoogleCallback(Request $request)
    {
        $redirect = urldecode($request->input('state.redirect_to', config('app.frontend_url')));

        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
        } catch (\Throwable $e) {
            return redirect($redirect . '/login?error=google_gagal');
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
