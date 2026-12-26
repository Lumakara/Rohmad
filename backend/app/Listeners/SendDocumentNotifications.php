<?php

namespace App\Listeners;

use App\Events\DocumentUploaded;
use App\Services\Notifications\NotificationDispatcher;
use App\Services\Notifications\Telegram\TelegramMonitorMessages;
use Illuminate\Contracts\Queue\ShouldQueue;

class SendDocumentNotifications implements ShouldQueue
{
    public function __construct(private readonly NotificationDispatcher $dispatcher) {}

    public function handle(DocumentUploaded $event): void
    {
        $d = $event->document;
        $msg = TelegramMonitorMessages::documentUploaded($d);
        $this->dispatcher->telegram('document.uploaded', $msg, 'Document', $d->id);
    }
}
