<?php

namespace App\Events;

use App\Models\User;

class UserLoggedIn
{
    public function __construct(
        public readonly User $user,
        public readonly ?string $ip = null,
    ) {}
}
