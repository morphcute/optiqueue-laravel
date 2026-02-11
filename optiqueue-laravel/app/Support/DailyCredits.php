<?php

namespace App\Support;

use App\Models\User;

class DailyCredits
{
    public static function ensureReset(User $user): void
    {
        if (($user->role ?? '') !== 'Student') {
            return;
        }

        $suspended = (bool) $user->is_suspended
            && $user->suspended_until
            && now()->lt($user->suspended_until);
        if ($suspended) {
            return;
        }

        $nowManila = ManilaTime::now();
        $last = $user->last_credit_reset;
        $lastManilaDate = $last ? $last->setTimezone('Asia/Manila')->toDateString() : null;

        if ($lastManilaDate === $nowManila->toDateString()) {
            return;
        }

        $user->queue_credits = 5;
        $user->last_credit_reset = now();
        $user->save();
    }
}

