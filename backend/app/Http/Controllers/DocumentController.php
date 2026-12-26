<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use App\Models\Document;
use App\Models\Matter;
use App\Http\Resources\DocumentResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class DocumentController extends Controller
{
    /** Daftar dokumen satu matter (difilter hak akses). */
    public function index(Matter $matter): \Illuminate\Http\Resources\Json\AnonymousResourceCollection
    {
        $this->authorizeAccess($matter);

        return DocumentResource::collection(
            $matter->documents()->orderByDesc('created_at')->get()
        );
    }

    /** Upload file ke storage privat (tangible: simpan di storage/app/private/documents). */
    public function store(Request $request, Matter $matter): DocumentResource
    {
        $this->authorizeAccess($matter);

        $data = $request->validate([
            'file' => ['required', 'file', 'max:51200'], // 50 MB
            'title' => ['sometimes', 'string', 'max:255'],
            'category' => ['sometimes', 'string', 'max:100'],
            'is_confidential' => ['sometimes', 'boolean'],
        ]);

        $folder = 'documents/matter-'.$matter->id;
        $path = $request->file('file')->store($folder, 'local');

        $document = Document::create([
            'matter_id' => $matter->id,
            'file_name' => $request->file('file')->getClientOriginalName(),
            'storage_path' => $path,
            'mime_type' => $request->file('file')->getMimeType(),
            'size' => $request->file('file')->getSize(),
            'status' => 'belum-diunggah',
        ]);

        \Illuminate\Support\Facades\Event::dispatch(new \App\Events\DocumentUploaded($document));

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'dokumen_diunggah',
            'description' => 'Dokumen '.$document->file_name.' diunggah.',
            'ip_address' => $request->ip(),
        ]);

        return new DocumentResource($document);
    }

    /** Unduh ber-otorisasi (private storage, tidak langsung expose URL). */
    public function download(Document $document): \Symfony\Component\HttpFoundation\BinaryFileResponse
    {
        $this->authorizeAccess($document->matter);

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
}
