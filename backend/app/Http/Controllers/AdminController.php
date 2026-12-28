<?php

namespace App\Http\Controllers;

use App\Models\Article;
use App\Models\Client;
use App\Models\ConsultationRequest;
use App\Models\Invoice;
use App\Models\Matter;
use App\Models\Appointment;
use App\Models\Advocate;
use App\Models\Ticket;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminController extends Controller
{
    /* ---------- Clients ---------- */

    public function clients(): \Illuminate\Http\JsonResponse
    {
        return response()->json(\App\Http\Resources\ClientResource::collection(Client::with('user')->orderBy('id', 'desc')->get())->resolve());
    }

    /**
     * Klien TIDAK dibuat manual oleh admin. Klien lahir saat user login
     * (PortalController::data auto-create). POST selalu 403.
     */
    public function storeClient(Request $request): \Illuminate\Http\JsonResponse
    {
        return response()->json([
            'message' => 'Klien dibuat otomatis saat user login. Penambahan manual dinonaktifkan.',
        ], 403);
    }

    public function updateClient(Request $request, Client $client): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'display_name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string'],
            'address' => ['sometimes', 'nullable', 'string'],
            'type' => ['sometimes', 'in:individu,badan-usaha'],
            'client_since' => ['sometimes', 'nullable', 'date'],
            'account_email_label' => ['sometimes', 'nullable', 'string', 'max:255'],
            'active_matters' => ['sometimes', 'nullable', 'integer', 'min:0'],
        ]);
        $client->update($data);
        return response()->json((new \App\Http\Resources\ClientResource($client))->resolve());
    }

    public function destroyClient(Client $client): \Illuminate\Http\Response
    {
        $client->delete();
        return response()->noContent();
    }

    /* ---------- Advocates ---------- */

    public function advocates(): \Illuminate\Http\JsonResponse
    {
        return response()->json(\App\Http\Resources\AdvocateResource::collection(Advocate::orderBy('id', 'desc')->get())->resolve());
    }

    public function storeAdvocate(Request $request): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'reference' => ['required', 'string', 'unique:advocates,reference', 'max:50'],
            'name' => ['required', 'string', 'max:255'],
            'display_name' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string'],
            'address' => ['nullable', 'string'],
            'license_number' => ['nullable', 'string', 'max:100'],
            'initials' => ['nullable', 'string', 'max:4'],
            'specialization' => ['nullable', 'string'],
            'capacity' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['nullable', 'boolean'],
            'avatar_url' => ['nullable', 'string'],
        ]);
        $advocate = Advocate::create($data);
        return response()->json((new \App\Http\Resources\AdvocateResource($advocate))->resolve(), 201);
    }

    public function updateAdvocate(Request $request, Advocate $advocate): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'display_name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string'],
            'address' => ['sometimes', 'nullable', 'string'],
            'license_number' => ['sometimes', 'nullable', 'string', 'max:100'],
            'initials' => ['sometimes', 'nullable', 'string', 'max:4'],
            'specialization' => ['sometimes', 'nullable', 'string'],
            'capacity' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'is_active' => ['sometimes', 'boolean'],
            'avatar_url' => ['sometimes', 'nullable', 'string'],
        ]);
        $advocate->update($data);
        return response()->json((new \App\Http\Resources\AdvocateResource($advocate))->resolve());
    }

    public function destroyAdvocate(Advocate $advocate): \Illuminate\Http\Response
    {
        $advocate->delete();
        return response()->noContent();
    }

    /* ---------- Invoices ---------- */

    public function invoices(): \Illuminate\Http\JsonResponse
    {
        return response()->json(\App\Http\Resources\InvoiceResource::collection(Invoice::with('client')->orderBy('id', 'desc')->get())->resolve());
    }

    public function storeInvoice(Request $request): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'reference' => ['required', 'string', 'unique:invoices,reference', 'max:50'],
            'client_id' => ['nullable', 'integer', 'exists:clients,id'],
            'amount' => ['required', 'numeric', 'min:0'],
            'status' => ['nullable', 'string', 'max:30'],
            'due_at' => ['nullable', 'date'],
            'matter_ref' => ['nullable', 'string', 'max:100'],
            'qr_url' => ['nullable', 'string'],
            'invoice_url' => ['nullable', 'string'],
            'items' => ['nullable', 'array'],
            'issued_at' => ['nullable', 'date'],
            'paid_at' => ['nullable', 'date'],
        ]);
        $invoice = Invoice::create($data);
        return response()->json((new \App\Http\Resources\InvoiceResource($invoice->load('client')))->resolve(), 201);
    }

    public function updateInvoice(Request $request, Invoice $invoice): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'reference' => ['sometimes', 'string', 'max:50'],
            'client_id' => ['sometimes', 'nullable', 'integer', 'exists:clients,id'],
            'amount' => ['sometimes', 'numeric', 'min:0'],
            'status' => ['sometimes', 'string', 'max:30'],
            'due_at' => ['sometimes', 'nullable', 'date'],
            'matter_ref' => ['sometimes', 'nullable', 'string', 'max:100'],
            'qr_url' => ['sometimes', 'nullable', 'string'],
            'invoice_url' => ['sometimes', 'nullable', 'string'],
            'items' => ['sometimes', 'nullable', 'array'],
            'issued_at' => ['sometimes', 'nullable', 'date'],
            'paid_at' => ['sometimes', 'nullable', 'date'],
        ]);
        $invoice->update($data);
        return response()->json((new \App\Http\Resources\InvoiceResource($invoice->load('client')))->resolve());
    }

    public function destroyInvoice(Invoice $invoice): \Illuminate\Http\Response
    {
        $invoice->delete();
        return response()->noContent();
    }

    /* ---------- Matters ---------- */

    public function matters(): \Illuminate\Http\JsonResponse
    {
        return response()->json(\App\Http\Resources\MatterResource::collection(Matter::orderBy('id', 'desc')->get())->resolve());
    }

    public function storeMatter(Request $request): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'reference' => ['required', 'string', 'unique:matters,reference', 'max:50'],
            'client_id' => ['nullable', 'integer', 'exists:clients,id'],
            'advocate_id' => ['nullable', 'integer', 'exists:advocates,id'],
            'status' => ['nullable', 'string', 'max:30'],
            'progress_percent' => ['nullable', 'integer', 'min:0', 'max:100'],
            'last_update' => ['nullable', 'string'],
            'next_step' => ['nullable', 'string'],
        ]);
        $matter = Matter::create($data);
        return response()->json((new \App\Http\Resources\MatterResource($matter))->resolve(), 201);
    }

    public function updateMatter(Request $request, Matter $matter): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'reference' => ['sometimes', 'string', 'max:50'],
            'client_id' => ['sometimes', 'nullable', 'integer', 'exists:clients,id'],
            'advocate_id' => ['sometimes', 'nullable', 'integer', 'exists:advocates,id'],
            'status' => ['sometimes', 'string', 'max:30'],
            'progress_percent' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:100'],
            'last_update' => ['sometimes', 'nullable', 'string'],
            'next_step' => ['sometimes', 'nullable', 'string'],
        ]);
        $matter->update($data);
        return response()->json((new \App\Http\Resources\MatterResource($matter))->resolve());
    }

    public function destroyMatter(Matter $matter): \Illuminate\Http\Response
    {
        $matter->delete();
        return response()->noContent();
    }

    /* ---------- Appointments ---------- */

    public function appointments(): \Illuminate\Http\JsonResponse
    {
        return response()->json(\App\Http\Resources\AppointmentResource::collection(Appointment::orderBy('id', 'desc')->get())->resolve());
    }

    public function storeAppointment(Request $request): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'reference' => ['required', 'string', 'unique:appointments,reference', 'max:50'],
            'matter_id' => ['nullable', 'integer', 'exists:matters,id'],
            'client_id' => ['nullable', 'integer', 'exists:clients,id'],
            'mode' => ['nullable', 'string', 'max:30'],
            'status' => ['nullable', 'string', 'max:30'],
            'scheduled_at' => ['nullable', 'date'],
        ]);
        $appointment = Appointment::create($data);
        return response()->json((new \App\Http\Resources\AppointmentResource($appointment))->resolve(), 201);
    }

    public function updateAppointment(Request $request, Appointment $appointment): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'reference' => ['sometimes', 'string', 'max:50'],
            'matter_id' => ['sometimes', 'nullable', 'integer', 'exists:matters,id'],
            'client_id' => ['sometimes', 'nullable', 'integer', 'exists:clients,id'],
            'mode' => ['sometimes', 'nullable', 'string', 'max:30'],
            'status' => ['sometimes', 'nullable', 'string', 'max:30'],
            'scheduled_at' => ['sometimes', 'nullable', 'date'],
        ]);
        $appointment->update($data);
        return response()->json((new \App\Http\Resources\AppointmentResource($appointment))->resolve());
    }

    public function destroyAppointment(Appointment $appointment): \Illuminate\Http\Response
    {
        $appointment->delete();
        return response()->noContent();
    }

    /* ---------- Articles ---------- */

    public function articles(): \Illuminate\Http\JsonResponse
    {
        return response()->json(\App\Http\Resources\ArticleResource::collection(Article::orderBy('id', 'desc')->get())->resolve());
    }

    public function storeArticle(Request $request): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'slug' => ['required', 'string', 'unique:articles,slug', 'max:100'],
            'title' => ['required', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'excerpt' => ['nullable', 'string'],
            'body' => ['nullable', 'array'],
            'author_name' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'string', 'in:draft,publish'],
            'cover_url' => ['nullable', 'string'],
            'keywords' => ['nullable', 'array'],
            'reading_minutes' => ['nullable', 'integer', 'min:1'],
            'published_at' => ['nullable', 'date'],
        ]);
        $article = Article::create($data);
        return response()->json((new \App\Http\Resources\ArticleResource($article))->resolve(), 201);
    }

    public function updateArticle(Request $request, Article $article): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'slug' => ['sometimes', 'string', 'max:100'],
            'title' => ['sometimes', 'string', 'max:255'],
            'category' => ['sometimes', 'nullable', 'string', 'max:100'],
            'excerpt' => ['sometimes', 'nullable', 'string'],
            'body' => ['sometimes', 'nullable', 'array'],
            'author_name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'status' => ['sometimes', 'string', 'in:draft,publish'],
            'cover_url' => ['sometimes', 'nullable', 'string'],
            'keywords' => ['sometimes', 'nullable', 'array'],
            'reading_minutes' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'published_at' => ['sometimes', 'nullable', 'date'],
        ]);
        $article->update($data);
        return response()->json((new \App\Http\Resources\ArticleResource($article))->resolve());
    }

    public function destroyArticle(Article $article): \Illuminate\Http\Response
    {
        $article->delete();
        return response()->noContent();
    }

    /* ---------- Konten & Perkara gabungan ---------- */

    /**
     * POST /admin/content — satu tombol "Tambah", modal pilih tipe:
     * 'artikel' | 'perkara' | 'layanan'. Simpan langsung dan tampil publik.
     */
    public function storeContent(Request $request): \Illuminate\Http\JsonResponse
    {
        $type = $request->string('type');

        $validated = match ($type) {
            'artikel' => $request->validate([
                'type' => ['required', 'string', 'in:artikel,perkara,layanan'],
                'slug' => ['required', 'string', 'unique:articles,slug', 'max:100'],
                'title' => ['required', 'string', 'max:255'],
                'category' => ['nullable', 'string', 'max:100'],
                'excerpt' => ['nullable', 'string'],
                'body' => ['nullable', 'array'],
                'author_name' => ['nullable', 'string', 'max:255'],
                'status' => ['nullable', 'string', 'in:draft,publish'],
                'cover_url' => ['nullable', 'string'],
                'keywords' => ['nullable', 'array'],
                'reading_minutes' => ['nullable', 'integer', 'min:1'],
                'published_at' => ['nullable', 'date'],
            ]),
            'perkara' => $request->validate([
                'type' => ['required', 'string', 'in:artikel,perkara,layanan'],
                'reference' => ['required', 'string', 'unique:matters,reference', 'max:50'],
                'client_id' => ['nullable', 'integer', 'exists:clients,id'],
                'advocate_id' => ['nullable', 'integer', 'exists:advocates,id'],
                'status' => ['nullable', 'string', 'max:30'],
                'progress_percent' => ['nullable', 'integer', 'min:0', 'max:100'],
                'last_update' => ['nullable', 'string'],
                'next_step' => ['nullable', 'string'],
            ]),
            'layanan' => $request->validate([
                'type' => ['required', 'string', 'in:artikel,perkara,layanan'],
                'slug' => ['required', 'string', 'unique:services,slug', 'max:100'],
                'title' => ['required', 'string', 'max:255'],
                'category' => ['required', 'in:Hukum,Perdata,Pidana,Bisnis,Properti,Administrasi'],
                'description' => ['nullable', 'string'],
                'price_from' => ['nullable', 'numeric', 'min:0'],
                'popular' => ['boolean'],
                'status' => ['required', 'in:draft,publish'],
            ]),
            default => abort(400, 'Tipe konten tidak valid: ' . $type),
        };

        $record = match ($type) {
            'artikel' => \App\Models\Article::create($validated),
            'perkara' => \App\Models\Matter::create($validated),
            'layanan' => \App\Models\Service::create($validated),
        };

        return response()->json([
            'type' => $type,
            'id' => $record->id,
            'message' => 'Konten disimpan dan akan tampil di publik.',
        ], 201);
    }

    public function tickets(): \Illuminate\Http\JsonResponse
    {
        return response()->json(Ticket::orderBy('id', 'desc')->get()->map(fn ($t) => [
            'id' => $t->id,
            'customerCode' => $t->customer_code,
            'clientName' => $t->client_name,
            'category' => $t->category,
            'status' => $t->status,
            'priority' => $t->priority,
            'assignedTo' => $t->assigned_to,
            'notes' => $t->notes,
            'createdAt' => $t->created_at?->toIso8601String(),
        ])->values());
    }

    public function storeTicket(Request $request): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'customer_code' => ['required', 'string', 'max:50'],
            'client_name' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'string', 'max:30'],
            'priority' => ['nullable', 'string', 'max:30'],
            'assigned_to' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
        ]);
        $ticket = Ticket::create($data);
        return response()->json([
            'id' => $ticket->id,
            'customerCode' => $ticket->customer_code,
            'clientName' => $ticket->client_name,
            'category' => $ticket->category,
            'status' => $ticket->status,
            'priority' => $ticket->priority,
            'assignedTo' => $ticket->assigned_to,
            'notes' => $ticket->notes,
            'createdAt' => $ticket->created_at?->toIso8601String(),
        ], 201);
    }

    public function updateTicket(Request $request, Ticket $ticket): \Illuminate\Http\JsonResponse
    {
        $data = $request->validate([
            'customer_code' => ['sometimes', 'string', 'max:50'],
            'client_name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'category' => ['sometimes', 'nullable', 'string', 'max:100'],
            'status' => ['sometimes', 'string', 'max:30'],
            'priority' => ['sometimes', 'nullable', 'string', 'max:30'],
            'assigned_to' => ['sometimes', 'nullable', 'string', 'max:255'],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);
        $ticket->update($data);
        return response()->json([
            'id' => $ticket->id,
            'customerCode' => $ticket->customer_code,
            'clientName' => $ticket->client_name,
            'category' => $ticket->category,
            'status' => $ticket->status,
            'priority' => $ticket->priority,
            'assignedTo' => $ticket->assigned_to,
            'notes' => $ticket->notes,
            'createdAt' => $ticket->created_at?->toIso8601String(),
        ]);
    }

    public function destroyTicket(Ticket $ticket): \Illuminate\Http\Response
    {
        $ticket->delete();
        return response()->noContent();
    }

    /* ---------- Permintaan (gabungan konsultasi + tiket) ---------- */

    /**
     * Satu daftar "Permintaan" dashboard admin: permintaan konsultasi
     * (ConsultationRequest) + tiket layanan (Ticket, kolom kind=tiket).
     * Kolom `kind`: 'konsultasi' | 'tiket'.
     */
    public function requests(): \Illuminate\Http\JsonResponse
    {
        $consultations = ConsultationRequest::with('client')->orderByDesc('created_at')->get()->map(fn ($c) => [
            'id' => $c->id,
            'kind' => 'konsultasi',
            'reference' => $c->reference,
            'subject' => $c->message,
            'clientName' => $c->client?->display_name ?? 'Belum login',
            'contactChannel' => $c->contact_channel,
            'status' => $c->status,
            'priority' => null,
            'assignedTo' => $c->advocate_id,
            'notes' => null,
            'createdAt' => $c->created_at?->toIso8601String(),
        ]);

        $tickets = Ticket::where('kind', 'tiket')->orderByDesc('created_at')->get()->map(fn ($t) => [
            'id' => $t->id,
            'kind' => 'tiket',
            'reference' => 'SH-'.str_pad((string) $t->id, 4, '0', STR_PAD_LEFT),
            'subject' => $t->notes ?? $t->client_name,
            'clientName' => $t->client_name,
            'contactChannel' => 'whatsapp',
            'status' => $t->status,
            'priority' => $t->priority,
            'assignedTo' => $t->assigned_to,
            'notes' => $t->notes,
            'createdAt' => $t->created_at?->toIso8601String(),
        ]);

        return response()->json(array_merge($consultations->all(), $tickets->all()));
    }
}
