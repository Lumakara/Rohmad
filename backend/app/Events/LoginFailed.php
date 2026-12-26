<?php

namespace App\Events;

class LoginFailed
{
    public function __construct(
        public readonly string $email,
        public readonly ?string $ip = null,
    ) {}
}
