<?php

namespace App\Http\Controllers\Api;

use App\Models\Call;
use App\Models\Queue;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QueueDisplayCallsController
{
    public function __invoke(Request $request): JsonResponse
    {
        $sinceParam = (string) $request->query('since', '');
        $since = null;

        if ($sinceParam !== '') {
            if (ctype_digit($sinceParam)) {
                $since = now('UTC')->setTimestamp((int) $sinceParam);
            } else {
                try {
                    $since = \Carbon\CarbonImmutable::parse($sinceParam, 'UTC');
                } catch (\Throwable) {
                    $since = null;
                }
            }
        }

        $since = $since ?? now('UTC')->subMinutes(5);

        try {
            $calls = Call::query()
                ->where('called_datetime', '>', $since)
                ->whereHas('queue', function ($q) {
                    $q->where('called', true)->where('missed', false);
                })
                ->with(['queue' => function ($q) {
                    $q->select(['id', 'preferred_prefix', 'ticket_number', 'service_id', 'transferred_ticket', 'transferred_service_id']);
                }])
                ->orderByDesc('called_datetime')
                ->limit(200)
                ->get(['id', 'called_datetime', 'counter_id', 'queue_id']);

            $counterIds = $calls->pluck('counter_id')->unique()->values();
            $counterNames = [];
            if ($counterIds->count() > 0) {
                $counterNames = \App\Models\Counter::query()
                    ->whereIn('id', $counterIds->all())
                    ->pluck('name', 'id')
                    ->all();
            }

            $serviceIds = $calls->map(function (Call $call) {
                $q = $call->queue;
                if (!$q) {
                    return null;
                }
                return $q->transferred_ticket && $q->transferred_service_id ? (int) $q->transferred_service_id : (int) $q->service_id;
            })->filter()->unique()->values();

            $serviceMap = [];
            if ($serviceIds->count() > 0) {
                $serviceMap = Service::query()
                    ->whereIn('id', $serviceIds->all())
                    ->pluck('name', 'id')
                    ->all();
            }

            $counterCallMap = [];
            foreach ($calls as $call) {
                $counterId = (int) $call->counter_id;
                if ($counterId <= 0) {
                    continue;
                }
                if (array_key_exists($counterId, $counterCallMap)) {
                    continue;
                }

                $counterName = $counterNames[$counterId] ?? ('Counter '.$counterId);
                $q = $call->queue;
                if (!$q) {
                    continue;
                }

                $effectiveServiceId = $q->transferred_ticket && $q->transferred_service_id ? (int) $q->transferred_service_id : (int) $q->service_id;
                $fullTicket = ($q->preferred_prefix ?? '').(string) ($q->ticket_number ?? '');

                $counterCallMap[$counterId] = [
                    'CallID' => $call->id,
                    'CounterName' => $counterName,
                    'CountersID' => $counterId,
                    'Prefix' => $q->preferred_prefix ?? '',
                    'TicketNumber' => $fullTicket,
                    'ServiceName' => $serviceMap[$effectiveServiceId] ?? 'Unknown',
                    'CalledDateTime' => $call->called_datetime->timezone('Asia/Manila')->format('h:i:s A'),
                ];
            }

            return response()->json(
                ['status' => 'success', 'calls' => array_values($counterCallMap)],
                200,
                ['Cache-Control' => 'no-store, max-age=0']
            );
        } catch (\Throwable) {
            return response()->json(
                ['status' => 'error', 'message' => 'Failed to fetch calls'],
                500,
                ['Cache-Control' => 'no-store, max-age=0']
            );
        }
    }
}
