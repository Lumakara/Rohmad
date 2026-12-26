<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AppointmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'matterId' => $this->matter_id,
            'clientId' => $this->client_id,
            'mode' => $this->mode,
            'status' => $this->status,
            'scheduledAt' => $this->scheduled_at?->toIso8601String(),
        ];
    }
}
