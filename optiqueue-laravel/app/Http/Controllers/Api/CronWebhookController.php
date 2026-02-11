<?php

namespace App\Http\Controllers\Api;

use App\Models\LoginSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;

class CronWebhookController
{
    private function expectedToken(): string
    {
        $envToken = (string) (env('CRON_WEBHOOK_TOKEN') ?? '');
        if ($envToken !== '') {
            return $envToken;
        }

        try {
            $row = LoginSetting::query()->find(1);
            $settings = is_array($row?->settings) ? $row->settings : [];
            $dbToken = (string) ($settings['cronWebhookToken'] ?? '');
            return $dbToken;
        } catch (\Throwable) {
            return '';
        }
    }

    public function run(Request $request): JsonResponse
    {
        $expected = $this->expectedToken();
        if ($expected === '') {
            return response()->json([
                'status' => 'error',
                'message' => 'Cron webhook token is not configured',
            ], 500)->header('Cache-Control', 'no-store');
        }

        $provided = (string) ($request->query('token') ?? $request->header('X-Cron-Token') ?? '');
        if ($provided === '' || !hash_equals($expected, $provided)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 401)->header('Cache-Control', 'no-store');
        }

        $startedAt = microtime(true);

        $args = [];
        if ($request->query('verbose')) {
            $args['--verbose'] = true;
        }

        Artisan::call('schedule:run', $args);
        $output = trim((string) Artisan::output());

        $durationMs = (int) round((microtime(true) - $startedAt) * 1000);

        if (strlen($output) > 6000) {
            $output = substr($output, 0, 6000) . "\n...(truncated)";
        }

        return response()->json([
            'status' => 'success',
            'durationMs' => $durationMs,
            'output' => $output,
        ])->header('Cache-Control', 'no-store');
    }
}

