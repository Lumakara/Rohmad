<?php

namespace App\Events;

use App\Models\Document;

class DocumentUploaded
{
    public function __construct(public readonly Document $document) {}
}
