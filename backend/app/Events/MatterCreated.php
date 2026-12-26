<?php

namespace App\Events;

use App\Models\Matter;

class MatterCreated
{
    public function __construct(public readonly Matter $matter) {}
}
