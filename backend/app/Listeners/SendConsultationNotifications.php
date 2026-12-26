<?php

namespace App\Listeners;

use App\Events\ConsultationCreated;
use App\Services\Notifications\NotificationDispatcher;
use App\Services\Notifications\Telegram\TelegramMonitorMessages;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendConsultationNotifications implements ShouldQueue
{
    public function __construct(private readonly NotificationDispatcher $dispatcher) {}

    public function handle(ConsultationCreated $event): void
    {
        $c = $event->consultation;
        $this->dispatcher->telegram('consultation.created', TelegramMonitorMessages::consultationNew($c), 'ConsultationRequest', $c->id);

        // Email ke klien (jika ada email) — placeholder, klien konsultasi anonim
        // tanpa email yang terdaftar; jadi hanya Telegram monitoring.
    }
}
