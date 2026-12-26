<?php

namespace App\Events;

use App\Models\User;

/**
 * Dipicu setelah registrasi berhasil. Notifikasi dikirim
 * simpan-first (NotificationDispatcher) agar tidak gagal saat frontend menunggu.
 */
class UserRegistered
{
    public function __construct(public readonly User $user) {}
}
