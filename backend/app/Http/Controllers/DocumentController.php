<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Document;
use App\Models\Matter;
use App\Http\Resources\DocumentResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DocumentController extends Controller
{
    private const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
    private const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'];
    private const ALLOWED_MIME = [
        'application/pdf' => 'pdf',
        'image/jpeg' => ['jpg', 'jpeg'],
        'image/png' => 'png',
    ];
    private const MAGIC = [
        'application/pdf' => '%PDF',
        'image/jpeg' => "\xFF\xD8\xFF",
        'image/png' => "\x89PNG\r\n\x1a\n",
    ];

    /** Daftar dokumen satu matter (difilter hak akses). */
    public function index(Matter $matter): \Illuminate\Http\Resources\Json\AnonymousResourceCollection
    {
        $this->authorizeAccess($matter);

        return DocumentResource::collection(
            $matter->documents()->orderByDesc('created_at')->get()
        );
    }

    /** Upload file ke storage privat (5 MB, magic bytes, UUID, encode ulang gambar). */
    public function store(Request $request, Matter $matter): mixed
    {
        $this->authorizeAccess($matter);

        $data = $request->validate([
            'file' => ['required', 'file', 'max:5120'], // 5 MB
            'title' => ['sometimes', 'string', 'max:255'],
            'category' => ['sometimes', 'string', 'max:100'],
            'is_confidential' => ['sometimes', 'boolean'],
        ]);

        $uploaded = $request->file('file');
        $size = $uploaded->getSize();
        if ($size > self::MAX_SIZE) {
            return response()->json(['message' => 'File maksimal 5 MB.'], 422);
        }

        $clientExt = strtolower($uploaded->getClientOriginalExtension());
        if (! in_array($clientExt, self::ALLOWED_EXTENSIONS, true)) {
            return response()->json(['message' => 'Ekstensi file tidak diizinkan.'], 422);
        }

        $content = File::get($uploaded->getRealPath());

        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mime = finfo_buffer($finfo, $content);
        finfo_close($finfo);

        if (! array_key_exists($mime, self::ALLOWED_MIME)) {
            return response()->json(['message' => 'Tipe file tidak diizinkan.'], 422);
        }

        if (! str_starts_with($content, self::MAGIC[$mime])) {
            return response()->json(['message' => 'Isi file tidak cocok dengan ekstensi.'], 422);
        }

        // ClamAV hanya aktif saat CLAMAV_ENABLED=true (production VPS).
        if (filter_var(env('CLAMAV_ENABLED', 'false'), FILTER_VALIDATE_BOOLEAN)) {
            $scan = $this->scanClamAV($uploaded->getRealPath());
            if ($scan !== true) {
                Log::warning('Upload ditolak: gagal scan ClamAV', [
                    'error' => $scan,
                    'ip_address' => $request->ip(),
                ]);
                return response()->json(['message' => 'Gagal memindai isi file.'], 422);
            }
        } else {
            Log::info('Upload dilewati scan ClamAV (CLAMAV_ENABLED=false)', [
                'ip_address' => $request->ip(),
            ]);
        }

        $binary = $content;
        if ($mime === 'image/jpeg' || $mime === 'image/png') {
            $reencoded = $this->reencodeImage($content, $mime);
            if ($reencoded === null) {
                return response()->json(['message' => 'Gambar tidak valid atau rusak.'], 422);
            }
            $binary = $reencoded;
        }

        $ext = $clientExt === 'jpeg' ? 'jpg' : $clientExt;
        $fileName = Str::uuid().'.'.$ext;
        $folder = 'documents/matter-'.$matter->id;
        Storage::disk('local')->put($folder.'/'.$fileName, $binary);

        $document = Document::create([
            'matter_id' => $matter->id,
            'file_name' => $uploaded->getClientOriginalName(),
            'storage_path' => $folder.'/'.$fileName,
            'mime_type' => $mime,
            'size' => strlen($binary),
            'status' => 'belum-diunggah',
        ]);

        \Illuminate\Support\Facades\Event::dispatch(new \App\Events\DocumentUploaded($document));

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'dokumen_diunggah',
            'description' => 'Dokumen '.$document->file_name.' diunggah.',
            'ip_address' => $request->ip(),
        ]);

        return response()->json((new DocumentResource($document))->resolve(), 201);
    }

    /** Unduh ber-otorisasi via signed URL (berlaku 5 menit). */
    public function download(Request $request, Document $document): \Symfony\Component\HttpFoundation\StreamedResponse
    {
        $this->authorizeAccess($document->matter);

        if (! $request->hasValidSignature()) {
            abort(403, 'Unduhan tidak berlaku atau sudah kedaluwarsa.');
        }

        return Storage::disk('local')->download(
            $document->storage_path,
            $document->file_name,
            ['Content-Type' => $document->mime_type]
        );
    }

    /** Hapus file fisik + record. */
    public function destroy(Document $document): \Illuminate\Http\JsonResponse
    {
        $this->authorizeAccess($document->matter);

        Storage::disk('local')->delete($document->storage_path);
        $document->delete();

        return response()->json(null, 204);
    }

    /** Admin/advokat semua; klien hanya matter miliknya. */
    protected function authorizeAccess(Matter $matter): void
    {
        $user = auth()->user();
        if (! $user) {
            abort(401);
        }
        if ($user->isAdmin() || ($user->isAdvocate() && optional($matter->advocate_id) === $user->advocate->id)) {
            return;
        }
        if ($user->isClient() && optional($matter->client_id) === optional($user->client)->id) {
            return;
        }
        abort(403, 'Tidak berhak mengakses dokumen matter ini.');
    }

    private function scanClamAV(string $path): bool|string
    {
        $cmd = 'clamscan --no-summary --stdout '.escapeshellarg($path);
        exec($cmd, $output, $code);
        if ($code === 0) {
            return true;
        }
        return $code === 1 ? 'virus terdeteksi' : (implode("\n", $output) ?? 'clamscan gagal');
    }

    private function reencodeImage(string $content, string $mime): ?string
    {
        $img = imagecreatefromstring($content);
        if ($img === false) {
            return null;
        }
        ob_start();
        $ok = $mime === 'image/png' ? imagepng($img) : imagejpeg($img, null, 85);
        imagedestroy($img);
        if (! $ok) {
            return null;
        }
        return ob_get_clean();
    }
}
