<?php

namespace App\Listeners;

use App\Events\UserRegistered;
use App\Services\Notifications\NotificationDispatcher;
use App\Services\Notifications\Telegram\TelegramMonitorMessages;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendUserRegisteredNotifications implements ShouldQueue
{
    public function __construct(private readonly NotificationDispatcher $dispatcher) {}

    public function handle(UserRegistered $event): void
    {
        $user = $event->user;
        $msg = TelegramMonitorMessages::userRegistered($user->id, $user->email);
        $this->dispatcher->telegram('user.registered', $msg, 'User', $user->id);

        // Welcome email via EmailJS
        $this->dispatcher->email(
            'user.welcome',
            $user->email,
            'Selamat datang di Rohmad',
            ['name' => $user->name, 'site_url' => config('emailjs.brand.site_url')],
            'welcome',
            'User',
            $user->id,
        );
    }
}
