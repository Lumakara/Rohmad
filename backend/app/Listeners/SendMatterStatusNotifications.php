<?php

namespace App\Listeners;

use App\Events\MatterStatusChanged;
use App\Services\Notifications\NotificationDispatcher;
use App\Services\Notifications\Telegram\TelegramMonitorMessages;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendMatterStatusNotifications implements ShouldQueue
{
    public function __construct(private readonly NotificationDispatcher $dispatcher) {}

    public function handle(MatterStatusChanged $event): void
    {
        $m = $event->matter;
        $msg = TelegramMonitorMessages::matterStatus($m, $event->oldStatus, $event->newStatus, $event->nextStep);
        $this->dispatcher->telegram('matter.status_changed', $msg, 'Matter', $m->id);
    }
}
