<?php

namespace App\Events;

use App\Models\ConsultationRequest;

class ConsultationCreated
{
    public function __construct(public readonly ConsultationRequest $consultation) {}
}
