<?php

namespace Tests\Feature;

use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PublicCatalogTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed();
    }

    public function test_katalog_layanan_publik_khazian_dan_publish(): void
    {
        Service::create([
            'slug' => 'penetapan-wilayah',
            'title' => 'Penetapan Wilayah',
            'category' => 'Administrasi',
            'description' => 'Bantuan penetapan wilayah',
            'price_from' => 500000,
            'popular' => true,
            'status' => 'publish',
        ]);
        Service::create([
            'slug' => 'draft-layanan',
            'title' => 'Layanan Draft',
            'category' => 'Hukum',
            'status' => 'draft',
        ]);

        $this->getJson('/api/services')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'penetapan-wilayah')
            ->assertJsonPath('data.0.popular', true)
            ->assertJsonPath('data.0.priceFrom', '500000.00');
    }

    public function test_katalog_tidak_mengembalikan_service_draft(): void
    {
        Service::create([
            'slug' => 'tidak-aktif',
            'title' => 'Tidak Aktif',
            'category' => 'Pidana',
            'status' => 'draft',
        ]);

        $this->getJson('/api/services')->assertJsonCount(0, 'data');
    }

    public function test_detail_layanan_publik(): void
    {
        $service = Service::create([
            'slug' => 'perdata',
            'title' => 'Perdata',
            'category' => 'Perdata',
            'status' => 'publish',
        ]);

        $this->getJson('/api/services/'.$service->id)
            ->assertOk()
            ->assertJsonPath('data.slug', 'perdata')
            ->assertJsonPath('data.title', 'Perdata');
    }

    public function test_admin_hanya_unduh_layanan_klien_tidak_boleh_tulis(): void
    {
        $klien = User::where('email', 'klien@rohmad.local')->first()
            ?? User::factory()->create(['role' => 'klien']);

        $this->actingAs($klien, 'sanctum')
            ->postJson('/api/services', [
                'slug' => 'x',
                'title' => 'X',
                'category' => 'Hukum',
                'status' => 'publish',
            ])->assertStatus(403);
    }

    public function test_super_admin_dapat_menciptakan_layanan(): void
    {
        $admin = User::where('email', 'admin@rohmad.local')->first();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/services', [
                'slug' => 'baru',
                'title' => 'Layanan Baru',
                'category' => 'Hukum',
                'status' => 'publish',
            ])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'baru');

        $this->assertDatabaseHas('services', ['slug' => 'baru']);
    }

    public function test_super_admin_validasi_gagal(): void
    {
        $admin = User::where('email', 'admin@rohmad.local')->first();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/services', [
                'slug' => 'baru',
                'title' => '',
                'category' => 'Tidak-Valid',
                'status' => 'invalid',
            ])->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'category', 'status']);
    }
}
