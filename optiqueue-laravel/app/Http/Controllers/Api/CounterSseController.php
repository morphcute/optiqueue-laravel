<?php

namespace App\Http\Controllers\Api;

use App\Models\Counter;
use App\Support\CounterData;
use Carbon\CarbonImmutable;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CounterSseController
{
    public function __invoke(string $id): StreamedResponse
    {
        $counterId = filter_var($id, FILTER_VALIDATE_INT);
        if ($counterId === false || $counterId <= 0) {
            return response()->stream(fn () => null, 400, ['Content-Type' => 'text/plain']);
        }

        $counter = Counter::query()->find($counterId);
        if (!$counter) {
            return response()->stream(fn () => null, 404, ['Content-Type' => 'text/plain']);
        }

        $serviceId = null;
        $serviceIdRaw = request()->query('serviceId');
        if ($serviceIdRaw !== null && $serviceIdRaw !== '') {
            $serviceId = (int) $serviceIdRaw;
        }

        return response()->stream(function () use ($counter, $serviceId) {
            while (connection_status() === CONNECTION_NORMAL) {
                $freshCounter = $counter->fresh();
                $nowUtc = CarbonImmutable::now('UTC');

                $isOnBreak = (bool) $freshCounter->is_on_break;
                if ($isOnBreak && $freshCounter->break_end_time && $freshCounter->break_end_time->lte($nowUtc)) {
                    $freshCounter->update(['is_on_break' => false]);
                    $freshCounter = $freshCounter->fresh();
                    $isOnBreak = false;
                }

                $breakPayload = [
                    'status' => 'success',
                    'isOnBreak' => $isOnBreak,
                    'breakStartTime' => $freshCounter->break_start_time?->toISOString(),
                    'breakEndTime' => $freshCounter->break_end_time?->toISOString(),
                    'breakReason' => $freshCounter->break_reason,
                ];

                $assignedPayload = [
                    'status' => 'success',
                    'data' => CounterData::assignedServices($freshCounter),
                ];

                $stats = CounterData::queueStats($freshCounter, $serviceId);
                $statsPayload = array_merge(['status' => 'success'], $stats);

                $this->send('break_status', $breakPayload);
                $this->send('assigned_services', $assignedPayload);
                $this->send('queue_stats', $statsPayload);

                @ob_flush();
                @flush();

                sleep(2);
            }
        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-store, no-cache, must-revalidate',
            'Connection' => 'keep-alive',
            'X-Accel-Buffering' => 'no',
        ]);
    }

    private function send(string $event, array $data): void
    {
        echo 'event: '.$event."\n";
        echo 'data: '.json_encode($data)."\n\n";
    }
}
