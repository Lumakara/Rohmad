<?php

namespace App\Listeners;

use App\Events\ConsultationStatusChanged;
use App\Services\Notifications\NotificationDispatcher;
use App\Services\Notifications\Telegram\TelegramMonitorMessages;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendConsultationStatusNotifications implements ShouldQueue
{
    public function __construct(private readonly NotificationDispatcher $dispatcher) {}

    public function handle(ConsultationStatusChanged $event): void
    {
        $c = $event->consultation;
        $msg = TelegramMonitorMessages::consultationStatus($c, $event->oldStatus, $event->newStatus);
        $this->dispatcher->telegram('consultation.status_changed', $msg, 'ConsultationRequest', $c->id);
    }
}
