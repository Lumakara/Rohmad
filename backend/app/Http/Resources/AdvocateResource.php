<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AdvocateResource extends JsonResource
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
            'licenseNumber' => $this->license_number,
            'initials' => $this->initials,
            'specialization' => $this->specialization,
            'isActive' => (bool) ($this->is_active ?? true),
            'capacity' => (int) ($this->capacity ?? 6),
            'avatarUrl' => $this->avatar_url,
        ];
    }
}
