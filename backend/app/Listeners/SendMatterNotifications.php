<?php

namespace App\Listeners;

use App\Events\MatterCreated;
use App\Services\Notifications\NotificationDispatcher;
use App\Services\Notifications\Telegram\TelegramMonitorMessages;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendMatterNotifications implements ShouldQueue
{
    public function __construct(private readonly NotificationDispatcher $dispatcher) {}

    public function handle(MatterCreated $event): void
    {
        $m = $event->matter;
        $msg = TelegramMonitorMessages::matterCreated($m);
        $this->dispatcher->telegram('matter.created', $msg, 'Matter', $m->id);
    }
}
