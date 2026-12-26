<?php

namespace App\Listeners;

use App\Events\LoginFailed;
use App\Events\UserLoggedIn;
use App\Services\Notifications\NotificationDispatcher;
use App\Services\Notifications\Telegram\TelegramMonitorMessages;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendAuthNotifications implements ShouldQueue
{
    public function __construct(private readonly NotificationDispatcher $dispatcher) {}

    public function handle(UserLoggedIn|LoginFailed $event): void
    {
        if ($event instanceof UserLoggedIn) {
            $user = $event->user;
            $msg = TelegramMonitorMessages::userLoggedIn(
                $user->id,
                $user->email,
                $user->role === 'admin' || $user->role === 'super-admin',
            );
            $this->dispatcher->telegram('user.logged_in', $msg, 'User', $user->id);
            return;
        }

        $msg = TelegramMonitorMessages::loginFailed($event->email, $event->ip);
        $this->dispatcher->telegram('login.failed', $msg, 'Auth', null);
    }
}
