<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MatterResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'clientId' => $this->client_id,
            'advocateId' => $this->advocate_id,
            'status' => $this->status,
            'progressPercent' => $this->progress_percent,
            'lastUpdate' => $this->last_update,
            'nextStep' => $this->next_step,
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
