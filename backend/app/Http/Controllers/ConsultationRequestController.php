<?php

namespace App\Http\Controllers;

use App\Models\ConsultationRequest;
use App\Http\Resources\ConsultationRequestResource;
use Illuminate\Http\Request;

class ConsultationRequestController extends Controller
{
    /** Klien sendiri melihat daftarnya. Admin/advokat melihat semua. */
    public function index(Request $request): \Illuminate\Http\Resources\Json\AnonymousResourceCollection
    {
        $query = ConsultationRequest::query();

        if ($request->user()?->role === 'klien') {
            $query->where('client_id', optional($request->user()->client)->id);
        }

        return ConsultationRequestResource::collection(
            $query->orderByDesc('created_at')->get()
        );
    }

    public function show(ConsultationRequest $request): ConsultationRequestResource
    {
        return new ConsultationRequestResource($request);
    }

    /** Public (formulir konsultasi). */
    public function store(Request $request): ConsultationRequestResource
    {
        $data = $request->validate([
            'client_id' => ['nullable', 'exists:clients,id'],
            'advocate_id' => ['nullable', 'exists:advocates,id'],
            'contact_channel' => ['required', 'in:formulir,whatsapp,booking'],
            'message' => ['required', 'string'],
            'scheduled_at' => ['nullable', 'date'],
        ]);

        $data['reference'] = 'CONS-'.date('Ym').'-'.strtoupper(bin2hex(random_bytes(3)));

        $consultation = ConsultationRequest::create($data);

        \Illuminate\Support\Facades\Event::dispatch(new \App\Events\ConsultationCreated($consultation));

        return new ConsultationRequestResource($consultation);
    }

    public function update(Request $request, ConsultationRequest $consultation): ConsultationRequestResource
    {
        $old = $consultation->status;
        $data = $request->validate([
            'status' => ['sometimes', 'in:baru,menunggu-konfirmasi,terjadwal,selesai,dibatalkan'],
            'scheduled_at' => ['sometimes', 'nullable', 'date'],
        ]);

        if (isset($data['status']) && $data['status'] !== $old) {
            \Illuminate\Support\Facades\Event::dispatch(new \App\Events\ConsultationStatusChanged($consultation, $old, $data['status']));
        }

        $consultation->update($data);

        return new ConsultationRequestResource($consultation);
    }

    public function destroy(ConsultationRequest $consultation): \Illuminate\Http\JsonResponse
    {
        $consultation->delete();

        return response()->json(null, 204);
    }
}
