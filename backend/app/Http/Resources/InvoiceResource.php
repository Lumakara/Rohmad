<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InvoiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'clientId' => $this->client_id,
            'clientName' => $this->whenLoaded('client', fn () => $this->client?->name ?? $this->client?->display_name ?? ''),
            'amount' => $this->amount,
            'status' => $this->status,
            'dueAt' => $this->due_at?->toIso8601String(),
            'issuedAt' => $this->issued_at?->toIso8601String(),
            'paidAt' => $this->paid_at?->toIso8601String(),
            'qrUrl' => $this->qr_url,
            'invoiceUrl' => $this->invoice_url,
            'matterRef' => $this->matter_ref,
            'items' => $this->items ?? [],
        ];
    }
}