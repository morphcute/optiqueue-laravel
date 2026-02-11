<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use App\Models\LoginSetting;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

$cron = [];
try {
    $row = LoginSetting::query()->find(1);
    $cron = is_array($row?->settings) ? $row->settings : [];
} catch (\Throwable) {
    $cron = [];
}

$enabled = (bool) ($cron['cronCreditsResetEnabled'] ?? true);
$time = (string) ($cron['cronCreditsResetTime'] ?? '00:00');
$tz = (string) ($cron['cronTimezone'] ?? 'Asia/Manila');
$credits = (int) ($cron['cronCreditsPerDay'] ?? 5);
$credits = max(1, min(999, $credits));

if (! preg_match('/^\d{2}:\d{2}$/', $time)) {
    $time = '00:00';
}
if (! in_array($tz, timezone_identifiers_list(), true)) {
    $tz = 'Asia/Manila';
}

if ($enabled) {
    Schedule::command("credits:reset --credits={$credits}")->dailyAt($time)->timezone($tz);
}
