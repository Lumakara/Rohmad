<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DocumentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'matterId' => $this->matter_id,
            'fileName' => $this->file_name,
            'mimeType' => $this->mime_type,
            'size' => $this->size,
            'status' => $this->status,
            'createdAt' => $this->created_at?->toIso8601String(),
            // storage_path sengaja tidak dikembalikan; unduhan via endpoint ber-otorisasi
        ];
    }
}
