<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TicketStatusSseController
{
    public function __invoke(Request $request, TicketStatusController $statusController): StreamedResponse
    {
        @set_time_limit(0);
        @ini_set('zlib.output_compression', '0');
        @ini_set('output_buffering', 'off');
        @ini_set('implicit_flush', '1');
        @ob_end_flush();
        @ob_implicit_flush(true);

        $token = (string) $request->query('token', '');

        $response = new StreamedResponse(function () use ($request, $statusController, $token) {
            $start = time();
            $maxRuntime = 120;
            $intervalSeconds = 4;
            $lastSentAt = 0;

            while (true) {
                if (connection_aborted()) {
                    break;
                }

                $now = time();
                if ($now - $start >= $maxRuntime) {
                    break;
                }

                if ($token !== '' && $now - $lastSentAt >= $intervalSeconds) {
                    $payload = $statusController($request)->getData(true);
                    $this->sendEvent('ticket', $payload);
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

