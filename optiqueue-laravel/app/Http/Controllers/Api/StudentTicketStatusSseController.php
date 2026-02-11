<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class StudentTicketStatusSseController
{
    public function __invoke(Request $request, StudentTicketStatusController $statusController): StreamedResponse
    {
        @set_time_limit(0);
        @ini_set('zlib.output_compression', '0');
        @ini_set('output_buffering', 'off');
        @ini_set('implicit_flush', '1');
        @ob_end_flush();
        @ob_implicit_flush(true);

        $response = new StreamedResponse(function () use ($request, $statusController) {
            $start = time();
            $maxRuntime = 120;
            $intervalSeconds = 1;
            $lastSentAt = 0;

            while (true) {
                if (connection_aborted()) {
                    break;
                }

                $now = time();
                if ($now - $start >= $maxRuntime) {
                    break;
                }

                if ($now - $lastSentAt >= $intervalSeconds) {
                    $payload = $statusController($request, app(\App\Services\TicketStatusService::class))->getData(true);
                    $this->sendEvent('status', $payload);
                    $lastSentAt = $now;
                }

                echo ": ping\n\n";
                flush();
                usleep(250000);
            }
        });

        $response->headers->set('Content-Type', 'text/event-stream');
        $response->headers->set('Cache-Control', 'no-cache');
        $response->headers->set('Connection', 'keep-alive');
        $response->headers->set('X-Accel-Buffering', 'no');

        return $response;
    }

    private function sendEvent(string $event, mixed $data): void
    {
        echo "event: {$event}\n";
        echo 'data: '.json_encode($data)."\n\n";
        flush();
    }
}

