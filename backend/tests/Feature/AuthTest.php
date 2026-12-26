<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    public function test_login_berhasil(): void
    {
        $res = $this->postJson('/api/login', [
            'email' => 'admin@rohmad.local',
            'password' => 'admin123',
        ]);

        $res->assertOk()
            ->assertJsonPath('user.role', 'super-admin')
            ->assertJsonPath('user.email', 'admin@rohmad.local');
    }

    public function test_login_password_salah_ditolak(): void
    {
        $this->postJson('/api/login', [
            'email' => 'admin@rohmad.local',
            'password' => 'salah',
        ])->assertStatus(401);
    }

    public function test_me_tanpa_login_401_json_bukan_redirect(): void
    {
        $this->getJson('/api/me')->assertStatus(401);
    }

    public function test_logout_tanpa_auth_ditolak(): void
    {
        $this->postJson('/api/logout')->assertStatus(401);
    }

    public function test_register_dan_data_tersimpan(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Klien Uji',
            'email' => 'klien.uji@rohmad.local',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
        ])->assertCreated()->assertJsonPath('user.role', 'klien');

        $this->assertDatabaseHas('users', [
            'email' => 'klien.uji@rohmad.local',
            'role' => 'klien',
        ]);
    }

    public function test_reset_password(): void
    {
        $token = 'token-uji';
        \Illuminate\Support\Facades\Cache::put(
            'password_reset_admin@rohmad.local',
            $token,
            now()->addMinutes(60)
        );

        $this->postJson('/api/reset-password', [
            'email' => 'admin@rohmad.local',
            'token' => $token,
            'password' => 'passwordbaru123',
            'password_confirmation' => 'passwordbaru123',
        ])->assertOk();

        $this->assertTrue(
            Hash::check('passwordbaru123', User::where('email', 'admin@rohmad.local')->value('password'))
        );
    }

    public function test_validasi_register_gagal(): void
    {
        $this->postJson('/api/register', ['name' => 'X'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'password']);
    }
}
