<?php

use App\Models\Client;
use App\Models\Document;
use App\Models\Matter;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DocumentUploadTest extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function setUp(): void
    {
        parent::setUp();
        // Listener DocumentUploaded kirim Telegram sungguhan saat QUEUE_CONNECTION=sync.
        \Illuminate\Support\Facades\Queue::fake();
    }

    private function admin(): User
    {
        return User::where('email', 'admin@rohmad.local')->firstOrFail();
    }

    private function matter(): Matter
    {
        $client = Client::create(['reference' => 'RM9001', 'name' => 'Client Doc', 'type' => 'individu']);

        return Matter::create(['reference' => 'M9001', 'client_id' => $client->id, 'status' => 'baru']);
    }

    public function test_upload_pdf_valid_tersimpan_di_storage_privat_dengan_nama_uuid(): void
    {
        Storage::fake('local');

        $pdf = UploadedFile::fake()->createWithContent('kontrak.pdf', "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF");

        $res = $this->actingAs($this->admin(), 'sanctum')
            ->postJson('/api/matters/'.$this->matter()->id.'/documents', ['file' => $pdf])
            ->assertCreated();

        $doc = Document::findOrFail($res->json('id'));

        $this->assertStringNotContainsString('kontrak.pdf', $doc->storage_path);
        $this->assertMatchesRegularExpression('/^documents\/matter-\d+\/[0-9a-f-]{36}\.pdf$/', $doc->storage_path);
        Storage::disk('local')->assertExists($doc->storage_path);
        $this->assertSame('application/pdf', $doc->mime_type);
    }

    public function test_upload_ditolak_lebih_dari_5mb(): void
    {
        Storage::fake('local');

        $big = UploadedFile::fake()->createWithContent('besar.pdf', "%PDF-1.4\n".str_repeat('A', 6 * 1024 * 1024));

        $this->actingAs($this->admin(), 'sanctum')
            ->postJson('/api/matters/'.$this->matter()->id.'/documents', ['file' => $big])
            ->assertStatus(422);

        $this->assertDatabaseCount('documents', 0);
    }

    public function test_upload_ditolak_ekstensi_terlarang(): void
    {
        Storage::fake('local');

        $php = UploadedFile::fake()->createWithContent('shell.php', '<?php echo 1;');

        $this->actingAs($this->admin(), 'sanctum')
            ->postJson('/api/matters/'.$this->matter()->id.'/documents', ['file' => $php])
            ->assertStatus(422);

        $this->assertDatabaseCount('documents', 0);
    }

    public function test_upload_ditolak_isi_tidak_cocok_dengan_ekstensi(): void
    {
        Storage::fake('local');

        // Ekstensi .pdf tapi isi teks biasa.
        $fake = UploadedFile::fake()->createWithContent('palsu.pdf', 'ini bukan pdf sama sekali');

        $this->actingAs($this->admin(), 'sanctum')
            ->postJson('/api/matters/'.$this->matter()->id.'/documents', ['file' => $fake])
            ->assertStatus(422);

        $this->assertDatabaseCount('documents', 0);
    }

    public function test_upload_tanpa_login_ditolak(): void
    {
        Storage::fake('local');

        $pdf = UploadedFile::fake()->createWithContent('a.pdf', "%PDF-1.4\n%%EOF");

        $this->postJson('/api/matters/'.$this->matter()->id.'/documents', ['file' => $pdf])
            ->assertStatus(401);
    }

    public function test_download_tanpa_signature_valid_ditolak_dan_dengan_signature_berhasil(): void
    {
        Storage::fake('local');

        $pdf = UploadedFile::fake()->createWithContent('kontrak.pdf', "%PDF-1.4\n%%EOF");

        $upload = $this->actingAs($this->admin(), 'sanctum')
            ->postJson('/api/matters/'.$this->matter()->id.'/documents', ['file' => $pdf])
            ->assertCreated();

        $id = $upload->json('id');

        // Tanpa signature → 403. Sekalian pakai response non-JSON karena middleware signed
        // mengembalikan 403 tanpa envelope JSON.
        $this->actingAs($this->admin(), 'sanctum')
            ->get('/api/documents/'.$id.'/download')
            ->assertStatus(403);

        // Dengan signature valid (5 menit) → 200.
        $url = \URL::temporarySignedRoute('documents.download', now()->addMinutes(5), ['document' => $id]);
        $res = $this->actingAs($this->admin(), 'sanctum')->get($url);
        $res->assertOk();

        // Signature kedaluwarsa → 403.
        $expired = \URL::temporarySignedRoute('documents.download', now()->subMinute(), ['document' => $id]);
        $this->actingAs($this->admin(), 'sanctum')->get($expired)->assertStatus(403);
    }
}
