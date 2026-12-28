<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ClientResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'userId' => $this->user_id,
            'reference' => $this->reference,
            'name' => $this->name,
            'displayName' => $this->display_name ?? $this->name,
            'phone' => $this->phone,
            'address' => $this->address,
            'type' => $this->type,
            'clientSince' => $this->client_since?->toDateString(),
            'accountEmailLabel' => $this->account_email_label,
            'activeMatters' => (int) ($this->active_matters ?? 0),
        ];
    }
}
