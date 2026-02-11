<?php

namespace App\Providers;

use App\Support\UserActionLogger;
use Illuminate\Auth\Events\Login;
use Illuminate\Auth\Events\Logout;
use Illuminate\Foundation\Support\Providers\EventServiceProvider as ServiceProvider;
use Illuminate\Support\Facades\Event;

class EventServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Event::listen(Login::class, function (Login $event) {
            $userId = $event->user?->id ?? null;
            if (!$userId) {
                return;
            }

            UserActionLogger::log('LOGIN', ['guard' => $event->guard], $userId, request());
        });

        Event::listen(Logout::class, function (Logout $event) {
            $userId = $event->user?->id ?? null;
            if (!$userId) {
                return;
            }

            UserActionLogger::log('LOGOUT', ['guard' => $event->guard], $userId, request());
        });
    }
}

