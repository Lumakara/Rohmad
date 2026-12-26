<?php

namespace App\Providers;

use App\Events\ConsultationCreated;
use App\Events\ConsultationStatusChanged;
use App\Events\DocumentUploaded;
use App\Events\LoginFailed;
use App\Events\MatterCreated;
use App\Events\MatterStatusChanged;
use App\Events\UserLoggedIn;
use App\Events\UserRegistered;
use App\Listeners\SendAuthNotifications;
use App\Listeners\SendConsultationNotifications;
use App\Listeners\SendConsultationStatusNotifications;
use App\Listeners\SendDocumentNotifications;
use App\Listeners\SendMatterNotifications;
use App\Listeners\SendMatterStatusNotifications;
use App\Listeners\SendUserRegisteredNotifications;
use Illuminate\Foundation\Support\Providers\EventServiceProvider as ServiceProvider;

class EventServiceProvider extends ServiceProvider
{
    protected $listen = [
        UserRegistered::class => [SendUserRegisteredNotifications::class],
        UserLoggedIn::class => [SendAuthNotifications::class],
        LoginFailed::class => [SendAuthNotifications::class],
        ConsultationCreated::class => [SendConsultationNotifications::class],
        ConsultationStatusChanged::class => [SendConsultationStatusNotifications::class],
        MatterCreated::class => [SendMatterNotifications::class],
        MatterStatusChanged::class => [SendMatterStatusNotifications::class],
        DocumentUploaded::class => [SendDocumentNotifications::class],
    ];

    public function boot(): void
    {
        parent::boot();
    }
}
