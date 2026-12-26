<?php

namespace App\Events;

use App\Models\ConsultationRequest;

class ConsultationStatusChanged
{
    public function __construct(public readonly ConsultationRequest $consultation, public readonly string $oldStatus, public readonly string $newStatus) {}
}
