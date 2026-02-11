<?php

namespace App\Http\Controllers\Api;

use App\Console\Commands\ResetQueueCredits;
use App\Models\LoginSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Str;

class CronSettingsController
{
    public function show(): JsonResponse
    {
        $row = LoginSetting::query()->find(1);
        $settings = is_array($row?->settings) ? $row->settings : [];

        return response()->json([
            'status' => 'success',
            'settings' => [
                'cronCreditsResetEnabled' => (bool) ($settings['cronCreditsResetEnabled'] ?? true),
                'cronCreditsResetTime' => (string) ($settings['cronCreditsResetTime'] ?? '00:00'),
                'cronTimezone' => (string) ($settings['cronTimezone'] ?? 'Asia/Manila'),
                'cronCreditsPerDay' => (int) ($settings['cronCreditsPerDay'] ?? 5),
                'cronLastCreditsResetRanAt' => $settings['cronLastCreditsResetRanAt'] ?? null,
            ],
        ]);
    }

    public function runCreditsReset(): JsonResponse
    {
        $row = LoginSetting::query()->firstOrNew(['id' => 1]);
        $settings = is_array($row->settings) ? $row->settings : [];
        $credits = (int) ($settings['cronCreditsPerDay'] ?? 5);
        $credits = max(1, min(999, $credits));

        Artisan::call(ResetQueueCredits::class, ['--credits' => $credits]);
        $output = Artisan::output();

        $settings['cronLastCreditsResetRanAt'] = now('UTC')->toISOString();
        $row->settings = $settings;
        $row->updated_at = now('UTC');
        $row->save();

        return response()->json([
            'status' => 'success',
            'output' => trim((string) $output),
            'ranAt' => $settings['cronLastCreditsResetRanAt'],
        ]);
    }

    public function scheduleList(): JsonResponse
    {
        Artisan::call('schedule:list');
        $output = Artisan::output();

        return response()->json([
            'status' => 'success',
            'output' => trim((string) $output),
        ]);
    }

    public function generateToken(): JsonResponse
    {
        $row = LoginSetting::query()->firstOrNew(['id' => 1]);
        $settings = is_array($row->settings) ? $row->settings : [];

        $token = Str::random(48);
        $settings['cronWebhookToken'] = $token;
        $row->settings = $settings;
        $row->updated_at = now('UTC');
        $row->save();

        return response()->json([
            'status' => 'success',
            'token' => $token,
        ]);
    }
}
