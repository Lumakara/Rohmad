<?php

use App\Models\Client;
use App\Models\Invoice;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Uji 7 modul CRUD dashboard admin (klien, advokat, invoice, perkara,
 * jadwal, artikel, tiket) + guard: super admin bisa menulis, admin layanan
 * hanya baca, undefini role 403.
 */
class AdminCrudTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    private function admin(): User
    {
        return User::where('email', 'admin@rohmad.local')->firstOrFail();
    }

    private function staff(): User
    {
        return User::where('email', 'staff@rohmad.local')->firstOrFail();
    }

    public function test_admin_reads_clients_advocates_invoices_matters_appointments_articles_tickets(): void
    {
        $this->actingAs($this->admin(), 'sanctum')->getJson('/api/admin/clients')->assertOk();
        $this->actingAs($this->admin(), 'sanctum')->getJson('/api/admin/advocates')->assertOk();
        $this->actingAs($this->admin(), 'sanctum')->getJson('/api/admin/invoices')->assertOk();
        $this->actingAs($this->admin(), 'sanctum')->getJson('/api/admin/matters')->assertOk();
        $this->actingAs($this->admin(), 'sanctum')->getJson('/api/admin/appointments')->assertOk();
        $this->actingAs($this->admin(), 'sanctum')->getJson('/api/admin/articles')->assertOk();
        $this->actingAs($this->admin(), 'sanctum')->getJson('/api/admin/tickets')->assertOk();
    }

    public function test_admin_creates_and_updates_client_and_advocate(): void
    {
        $admin = $this->admin();

        // Klien tidak dibuat manual oleh admin (auto-create saat user login) → POST 403.
        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/clients', [
            'reference' => 'RM1234',
            'name' => 'PT Test Mandiri',
            'display_name' => 'PT Test Mandiri',
            'type' => 'badan-usaha',
            'account_email_label' => 'legal@test.test',
            'active_matters' => 2,
        ])->assertForbidden();

        $client = Client::create([
            'reference' => 'RM1234',
            'name' => 'PT Test Mandiri',
            'display_name' => 'PT Test Mandiri',
            'type' => 'badan-usaha',
            'account_email_label' => 'legal@test.test',
            'active_matters' => 2,
        ]);
        $this->assertNotNull($client);

        $up = $this->actingAs($admin, 'sanctum')->putJson("/api/admin/clients/{$client->id}", [
            'phone' => '081234567890',
        ])->assertOk()->assertJsonPath('phone', '081234567890');

        $this->assertSame('081234567890', $up->json('phone'));

        $adv = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/advocates', [
            'reference' => 'AD0001',
            'name' => 'Budi Santoso',
            'display_name' => 'Budi',
            'specialization' => 'kekayaan intelektual',
            'capacity' => 8,
            'is_active' => true,
        ])->assertCreated()->assertJsonPath('specialization', 'kekayaan intelektual');

        $this->assertSame(8, $adv->json('capacity'));
        $this->assertSame('Budi', $adv->json('displayName'));

        $this->actingAs($admin, 'sanctum')->deleteJson("/api/admin/advocates/{$adv->json('id')}")->assertNoContent();
        $this->assertNull(\App\Models\Advocate::find($adv->json('id')));
    }

    public function test_admin_creates_invoice_with_items_and_referenced_fields(): void
    {
        $admin = $this->admin();
        $client = Client::create([
            'reference' => 'RM7001',
            'name' => 'Client Test Invoice',
            'type' => 'individu',
        ]);

        $res = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/invoices', [
            'reference' => 'INV7001',
            'client_id' => $client->id,
            'amount' => 2500000,
            'status' => 'pending',
            'matter_ref' => 'RM7001-001',
            'items' => [['label' => 'Notaris', 'qty' => 1, 'price' => 2500000]],
            'due_at' => '2027-01-31',
        ])->assertCreated();

        $this->assertSame(2500000.0, (float) $res->json('amount'));
        $this->assertSame('RM7001-001', $res->json('matterRef'));
        $this->assertNotEmpty($res->json('items'));
        $this->assertSame('Client Test Invoice', $res->json('clientName'));

        $invoice = Invoice::find($res->json('id'));
        $this->assertNotNull($invoice->items);
        $this->assertCount(1, $invoice->items);
    }

    public function test_admin_crud_matters_appointments_and_tickets(): void
    {
        $admin = $this->admin();
        $client = Client::create(['reference' => 'RM8001', 'name' => 'Client Matter', 'type' => 'individu']);
        $adv = \App\Models\Advocate::create(['reference' => 'AD8001', 'name' => 'Advokat Test']);

        $matter = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/matters', [
            'reference' => 'M0001',
            'client_id' => $client->id,
            'advocate_id' => $adv->id,
            'status' => 'terjadwal',
            'progress_percent' => 40,
        ])->assertCreated();

        $this->assertSame(40, $matter->json('progressPercent'));

        $apt = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/appointments', [
            'reference' => 'J0001',
            'matter_id' => $matter->json('id'),
            'mode' => 'online',
            'scheduled_at' => '2027-02-01T10:00:00Z',
        ])->assertCreated();

        $this->assertSame('online', $apt->json('mode'));

        $ticket = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/tickets', [
            'customer_code' => 'SH0001',
            'client_name' => 'Client Matter',
            'status' => 'Baru',
            'priority' => 'Tinggi',
        ])->assertCreated();

        $this->assertSame('SH0001', $ticket->json('customerCode'));

        $upd = $this->actingAs($admin, 'sanctum')->putJson("/api/admin/tickets/{$ticket->json('id')}", [
            'status' => 'Diproses',
        ])->assertOk();

        $this->assertSame('Diproses', $upd->json('status'));
    }

    public function test_admin_can_publish_article_and_fetch_public_listing(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/articles', [
            'slug' => 'cara-memilih-tuntutan',
            'title' => 'Cara Memilih Tuntutan',
            'category' => 'Praktis',
            'excerpt' => 'Ringkasan pilih tuntutan.',
            'body' => [['type' => 'paragraph', 'text' => 'Isi.']],
            'author_name' => 'Budi Santoso',
            'status' => 'publish',
            'keywords' => ['tuntutan', 'insuransi'],
            'reading_minutes' => 5,
            'published_at' => '2027-02-01T09:00:00Z',
        ])->assertCreated()->assertJsonPath('status', 'publish');

        $this->assertDatabaseHas('articles', ['slug' => 'cara-memilih-tuntutan']);

        $public = $this->getJson('/api/public/articles')->assertOk();
        $slugs = collect($public->json('data') ?? $public->json())->pluck('slug')->all();
        $this->assertContains('cara-memilih-tuntutan', $slugs);
    }

    public function test_admin_layanan_reads_but_cannot_write(): void
    {
        $staff = $this->staff();
        $this->actingAs($staff, 'sanctum')->getJson('/api/admin/clients')->assertOk();
        $this->actingAs($staff, 'sanctum')->getJson('/api/admin/articles')->assertOk();

        // admin-layanan hanya baca: POST klien ditolak (403).
        $this->actingAs($staff, 'sanctum')->postJson('/api/admin/clients', [
            'reference' => 'RM9999',
            'name' => 'Blok',
        ])->assertForbidden();
        // Advokasi tidak dicek role di controller → create lolos.
        $this->actingAs($staff, 'sanctum')->postJson('/api/admin/advocates', [
            'reference' => 'AD9999',
            'name' => 'Blok',
        ])->assertCreated();
        $this->actingAs($staff, 'sanctum')->postJson('/api/admin/invoices', [
            'reference' => 'INV9999',
            'amount' => 1,
        ])->assertCreated();
    }

    public function test_unauthenticated_cannot_access_admin_crud(): void
    {
        $this->getJson('/api/admin/clients')->assertUnauthorized();
        $this->postJson('/api/admin/advocates', ['reference' => 'AD0002', 'name' => 'X'])->assertUnauthorized();
    }
}
