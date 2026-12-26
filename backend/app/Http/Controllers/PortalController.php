<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\Matter;
use App\Models\Invoice;
use App\Models\Appointment;
use App\Models\Document;
use App\Models\ClientMessage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class PortalController extends Controller
{
    /** Kembalikan semua data portal milik klien yang sedang login (satu tarikan). */
    public function data(Request $request)
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Belum login.'], 401);
        }

        $client = Client::where('user_id', $user->id)->first();
        if (! $client && $user->isClient()) {
            $client = Client::create([
                'user_id' => $user->id,
                'reference' => 'CLI-'.str_pad((string) $user->id, 4, '0', STR_PAD_LEFT),
                'name' => $user->name,
                'type' => 'individu',
            ]);
        }

        if (! $client) {
            return response()->json([
                'profile' => null,
                'matters' => [],
                'invoices' => [],
                'appointments' => [],
                'documents' => [],
                'notes' => [],
                'messages' => [],
            ]);
        }

        $profile = [
            'id' => $client->id,
            'reference' => $client->reference,
            'displayName' => $client->name,
            'type' => $client->type,
            'clientSince' => $client->created_at?->format('Y-m-d') ?? '',
            'accountEmailLabel' => '',
            'activeMatters' => $client->matters()->whereIn('status', ['aktif', 'diproses'])->count(),
            'email' => $user->email,
        ];

        $matters = Matter::where('client_id', $client->id)
            ->orderByDesc('last_update')
            ->get()
            ->map(fn ($m) => [
                'id' => $m->id,
                'reference' => $m->reference,
                'clientId' => $m->client_id,
                'serviceSlug' => '',
                'title' => $m->title ?? '',
                'status' => $m->status,
                'advocateId' => $m->advocate_id,
                'openedAt' => $m->created_at?->format('Y-m-d H:i:s') ?? '',
                'lastUpdate' => $m->last_update,
                'nextStep' => $m->next_step ?? '',
                'clientVisibleSummary' => '',
                'registrationStatus' => 'baru',
                'progressPercent' => (int) ($m->progress_percent ?? 0),
            ]);

        $invoices = Invoice::where('client_id', $client->id)
            ->orderByDesc('due_at')
            ->get()
            ->map(fn ($i) => [
                'id' => $i->id,
                'reference' => $i->reference,
                'clientName' => $client->name,
                'matterRef' => '',
                'amount' => (float) $i->amount,
                'status' => $i->status,
                'issuedAt' => $i->due_at?->format('Y-m-d') ?? '',
                'invoiceUrl' => null,
            ]);

        $appointments = Appointment::where('client_id', $client->id)
            ->orderBy('scheduled_at')
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'reference' => $a->reference,
                'matterId' => $a->matter_id,
                'clientId' => $a->client_id,
                'title' => $a->title ?? '',
                'mode' => in_array($a->mode, ['kantor', 'online']) ? $a->mode : 'online',
                'scheduledAt' => $a->scheduled_at?->format('Y-m-d H:i') ?? '',
                'durationMinutes' => 30,
                'locationLabel' => '',
                'status' => $a->status,
                'PIC' => '',
            ]);

        $documents = Document::whereIn('matter_id', $matters->pluck('id'))
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($d) => [
                'id' => $d->id,
                'matterId' => $d->matter_id,
                'label' => $d->file_name ?? '',
                'status' => $d->status,
                'note' => '',
                'updatedAt' => $d->updated_at?->format('Y-m-d') ?? '',
            ]);

        $notes = ClientMessage::whereIn('matter_id', $matters->pluck('id'))
            ->where('sender', 'sapahukum')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($n) => [
                'id' => $n->id,
                'matterId' => $n->matter_id,
                'title' => '',
                'body' => $n->message ?? '',
                'authorLabel' => 'Tim SapaHukum',
                'createdAt' => $n->created_at?->format('Y-m-d') ?? '',
            ]);

        $messages = ClientMessage::whereIn('matter_id', $matters->pluck('id'))
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($m) => [
                'id' => $m->id,
                'matterId' => $m->matter_id,
                'sender' => $m->sender,
                'channel' => $m->channel,
                'subject' => '',
                'body' => $m->message ?? '',
                'sentAt' => $m->created_at?->format('Y-m-d') ?? '',
            ]);

        return response()->json([
            'profile' => $profile,
            'matters' => $matters,
            'invoices' => $invoices,
            'appointments' => $appointments,
            'documents' => $documents,
            'notes' => $notes,
            'messages' => $messages,
        ]);
    }
}
