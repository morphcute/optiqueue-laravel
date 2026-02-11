<?php

namespace App\Http\Controllers\Api;

use App\Models\Call;
use App\Models\Counter;
use App\Models\Queue;
use App\Models\StudentTicket;
use App\Support\ManilaTime;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QueueCallController
{
    public function __invoke(Request $request): JsonResponse
    {
        $usersID = $request->input('usersID') ?? $request->query('usersID');
        $counterid = $request->input('counterid') ?? $request->query('counterid');
        $serviceid = $request->input('serviceid') ?? $request->query('serviceid');

        $usersIdNum = filter_var($usersID, FILTER_VALIDATE_INT);
        $counterIdNum = filter_var($counterid, FILTER_VALIDATE_INT);

        if ($usersIdNum === false || $counterIdNum === false) {
            return response()->json(['status' => 'error', 'message' => 'Missing or invalid usersID/counterid'], 400);
        }

        $requestedServiceId = null;
        if ($serviceid !== null && $serviceid !== '') {
            $requestedServiceId = filter_var($serviceid, FILTER_VALIDATE_INT);
            if ($requestedServiceId === false) {
                return response()->json(['status' => 'error', 'message' => 'Invalid serviceid'], 400);
            }
        }

        $counter = Counter::query()->find($counterIdNum);
        if (!$counter) {
            return response()->json(['status' => 'error', 'message' => 'Counter not found'], 404);
        }

        $serviceIds = $counter->assignedServiceIds();
        if (count($serviceIds) === 0) {
            return response()->json(['status' => 'error', 'message' => 'Counter has no assigned services'], 400);
        }

        if ($requestedServiceId !== null && !in_array($requestedServiceId, $serviceIds, true)) {
            return response()->json(['status' => 'error', 'message' => 'Counter not assigned to requested service'], 403);
        }

        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();
        $nowUtc = now('UTC');

        $perf = [
            'startUtc' => $startUtc->toISOString(),
            'endUtc' => $endUtc->toISOString(),
        ];

        $result = DB::transaction(function () use ($startUtc, $endUtc, $requestedServiceId, $serviceIds, $nowUtc, $counterIdNum, $usersIdNum) {
            $queueQuery = Queue::query()
                ->whereBetween('created_datetime', [$startUtc, $endUtc])
                ->where('called', false)
                ->where('missed', false)
                ->where('canceled_by_user', false)
                ->where(function ($q) use ($serviceIds, $requestedServiceId) {
                    $ids = $requestedServiceId !== null ? [$requestedServiceId] : $serviceIds;
                    $q->where(function ($q2) use ($ids) {
                        $q2->where('transferred_ticket', false)->whereIn('service_id', $ids);
                    })->orWhere(function ($q2) use ($ids) {
                        $q2->where('transferred_ticket', true)->whereIn('transferred_service_id', $ids);
                    });
                })
                ->orderBy('created_datetime')
                ->lockForUpdate();

            $nextQueue = $queueQuery->first();
            if (!$nextQueue) {
                return ['status' => 'empty'];
            }

            $affected = Queue::query()
                ->whereKey($nextQueue->id)
                ->where('called', false)
                ->update(['called' => true]);

            if ($affected !== 1) {
                return ['status' => 'retry'];
            }

            $call = Call::query()->create([
                'queue_id' => $nextQueue->id,
                'counter_id' => $counterIdNum,
                'user_id' => $usersIdNum,
                'called_datetime' => $nowUtc,
            ]);

            StudentTicket::query()
                ->where('queue_id', $nextQueue->id)
                ->update(['status' => 'called']);

            $effectiveServiceId = $nextQueue->transferred_ticket ? ($nextQueue->transferred_service_id ?: $nextQueue->service_id) : $nextQueue->service_id;

            return [
                'status' => 'success',
                'queue' => $nextQueue,
                'call' => $call,
                'effectiveServiceId' => (int) $effectiveServiceId,
            ];
        });

        if ($result['status'] === 'empty') {
            return response()->json(['status' => 'empty'], 200, [
                'Cache-Control' => 'no-store, no-cache, must-revalidate',
            ]);
        }

        if ($result['status'] === 'retry') {
            return response()->json(['status' => 'retry'], 409, [
                'Cache-Control' => 'no-store, no-cache, must-revalidate',
            ]);
        }

        /** @var Queue $queue */
        $queue = $result['queue'];
        $prefix = $queue->preferred_prefix ?? '';
        $ticketNumber = (string) ($queue->ticket_number ?? '');
        $fullTicketNumber = $prefix.$ticketNumber;

        return response()->json([
            'status' => 'success',
            'queueid' => $queue->id,
            'TicketNumber' => $ticketNumber,
            'Prefix' => $prefix,
            'FullTicketNumber' => $fullTicketNumber,
            'EffectiveServiceID' => $result['effectiveServiceId'],
            'message' => 'Ticket called successfully',
            '_perf' => $perf,
        ], 200, [
            'Cache-Control' => 'no-store, no-cache, must-revalidate',
        ]);
    }
}

