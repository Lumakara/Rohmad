<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ConsultationRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'clientId' => $this->client_id,
            'advocateId' => $this->advocate_id,
            'contactChannel' => $this->contact_channel,
            'message' => $this->message,
            'status' => $this->status,
            'scheduledAt' => $this->scheduled_at?->toIso8601String(),
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
