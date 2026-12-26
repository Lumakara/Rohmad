<?php

namespace App\Events;

use App\Models\Matter;

class MatterStatusChanged
{
    public function __construct(
        public readonly Matter $matter,
        public readonly string $oldStatus,
        public readonly string $newStatus,
        public readonly string $nextStep = '',
    ) {}
}
