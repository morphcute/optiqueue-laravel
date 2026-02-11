<?php

namespace App\Http\Controllers\Api;

use App\Models\Call;
use App\Models\Counter;
use App\Models\Queue;
use App\Support\ManilaTime;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QueueStatusController
{
    private const ITEMS_PER_PAGE = 20;

    public function __invoke(Request $request): JsonResponse
    {
        $page = (int) ($request->query('page', 1));
        $counterid = $request->query('counterid');
        $usersID = $request->query('usersID');

        $counterIdNum = filter_var($counterid, FILTER_VALIDATE_INT);
        if ($counterIdNum === false) {
            return response()->json(['status' => 'error', 'message' => 'counterid is required'], 400);
        }

        $counter = Counter::query()->find($counterIdNum);
        if (!$counter) {
            return response()->json(['status' => 'error', 'message' => 'Counter not found'], 404);
        }

        $serviceIds = $counter->assignedServiceIds();
        if (count($serviceIds) === 0) {
            return response()->json([
                'status' => 'success',
                'usersID' => $usersID ? (int) $usersID : 0,
                'counterID' => $counterIdNum,
                'totalQueue' => 0,
                'served' => 0,
                'avgTimeMinutes' => 0,
                'serviceGroups' => [],
                'pagination' => [
                    'currentPage' => 1,
                    'totalPages' => 1,
                    'itemsPerPage' => self::ITEMS_PER_PAGE,
                ],
            ]);
        }

        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();

        $totalQueue = Queue::query()
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->where('called', false)
            ->where('missed', false)
            ->where('canceled_by_user', false)
            ->where(function ($q) use ($serviceIds) {
                $q->where(function ($q2) use ($serviceIds) {
                    $q2->where('transferred_ticket', false)->whereIn('service_id', $serviceIds);
                })->orWhere(function ($q2) use ($serviceIds) {
                    $q2->where('transferred_ticket', true)->whereIn('transferred_service_id', $serviceIds);
                });
            })
            ->count();

        $served = Queue::query()
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->where('called', true)
            ->where(function ($q) use ($serviceIds) {
                $q->where(function ($q2) use ($serviceIds) {
                    $q2->where('transferred_ticket', false)->whereIn('service_id', $serviceIds);
                })->orWhere(function ($q2) use ($serviceIds) {
                    $q2->where('transferred_ticket', true)->whereIn('transferred_service_id', $serviceIds);
                });
            })
            ->count();

        $servedCalls = Call::query()
            ->where('counter_id', $counterIdNum)
            ->whereBetween('called_datetime', [$startUtc, $endUtc])
            ->with(['queue' => function ($q) {
                $q->select(['id', 'created_datetime']);
            }])
            ->get(['id', 'called_datetime', 'queue_id']);

        $avgTimeMinutes = 0.0;
        if ($servedCalls->count() > 0) {
            $totalSeconds = 0.0;
            foreach ($servedCalls as $call) {
                $created = $call->queue?->created_datetime?->getTimestamp() ?? 0;
                $called = $call->called_datetime?->getTimestamp() ?? 0;
                $diffSeconds = max($called - $created, 0);
                $totalSeconds += $diffSeconds;
            }
            $avgTimeMinutes = ($totalSeconds / $servedCalls->count()) / 60;
        }

        $serviceMetadata = DB::table('queues as q')
            ->join('services as s', DB::raw('COALESCE(NULLIF(q.transferred_service_id, 0), q.service_id)'), '=', 's.id')
            ->whereBetween('q.created_datetime', [$startUtc, $endUtc])
            ->where('q.missed', 0)
            ->where('q.canceled_by_user', 0)
            ->whereIn(DB::raw('COALESCE(NULLIF(q.transferred_service_id, 0), q.service_id)'), $serviceIds)
            ->groupBy('serviceId', 'serviceName')
            ->orderBy('serviceName')
            ->get([
                DB::raw('COALESCE(NULLIF(q.transferred_service_id, 0), q.service_id) as serviceId'),
                DB::raw('s.name as serviceName'),
                DB::raw('COUNT(*) as totalCount'),
                DB::raw('SUM(CASE WHEN q.called = 0 THEN 1 ELSE 0 END) as waitingCount'),
                DB::raw('SUM(CASE WHEN q.called = 1 THEN 1 ELSE 0 END) as calledCount'),
            ]);

        $rows = DB::table('queues as q')
            ->leftJoin('calls as c', 'q.id', '=', 'c.queue_id')
            ->join('services as s', 'q.service_id', '=', 's.id')
            ->leftJoin('services as ts', 'q.transferred_service_id', '=', 'ts.id')
            ->whereBetween('q.created_datetime', [$startUtc, $endUtc])
            ->where('q.missed', 0)
            ->where('q.canceled_by_user', 0)
            ->where(function ($q2) use ($serviceIds) {
                $q2->where(function ($q3) use ($serviceIds) {
                    $q3->where('q.transferred_ticket', 0)->whereIn('q.service_id', $serviceIds);
                })->orWhere(function ($q3) use ($serviceIds) {
                    $q3->where('q.transferred_ticket', 1)->whereIn('q.transferred_service_id', $serviceIds);
                });
            })
            ->groupBy([
                'q.id',
                'q.ticket_number',
                'q.preferred_prefix',
                'q.service_id',
                'q.transferred_ticket',
                'q.transferred_service_id',
                's.name',
                'ts.name',
                'q.called',
                'q.missed',
                'q.created_datetime',
            ])
            ->orderBy(DB::raw('COALESCE(NULLIF(q.transferred_service_id, 0), q.service_id)'))
            ->orderByRaw('CASE WHEN q.called = 0 THEN 0 ELSE 1 END')
            ->orderBy('q.created_datetime')
            ->get([
                DB::raw('q.id as QueueID'),
                DB::raw('q.ticket_number as TicketNumber'),
                DB::raw('q.preferred_prefix as PreferredPrefix'),
                DB::raw('q.service_id as ServiceID'),
                DB::raw('q.transferred_ticket as TransferredTicket'),
                DB::raw('q.transferred_service_id as TransferredServiceID'),
                DB::raw('s.name as OriginalServiceName'),
                DB::raw('ts.name as TransferredServiceName'),
                DB::raw('q.called as Called'),
                DB::raw('q.missed as Missed'),
                DB::raw('q.created_datetime as CreatedDateTime'),
                DB::raw('MAX(c.called_datetime) as CalledDateTime'),
            ]);

        $serviceGroupsMap = [];
        foreach ($serviceMetadata as $meta) {
            $serviceId = (int) $meta->serviceId;
            $serviceGroupsMap[$serviceId] = [
                'serviceId' => $serviceId,
                'serviceName' => (string) $meta->serviceName,
                'queues' => [],
                'totalCount' => (int) $meta->totalCount,
                'waitingCount' => (int) $meta->waitingCount,
                'calledCount' => (int) $meta->calledCount,
            ];
        }

        foreach ($rows as $q) {
            $effectiveServiceID = ((int) $q->TransferredTicket) === 1 ? (int) $q->TransferredServiceID : (int) $q->ServiceID;
            if (isset($serviceGroupsMap[$effectiveServiceID])) {
                $serviceGroupsMap[$effectiveServiceID]['queues'][] = $q;
            }
        }

        $skip = max(0, ($page - 1) * self::ITEMS_PER_PAGE);
        $serviceGroups = [];
        foreach (array_values($serviceGroupsMap) as $group) {
            $totalPages = max(1, (int) ceil($group['totalCount'] / self::ITEMS_PER_PAGE));
            $currentPage = min(max($page, 1), $totalPages);
            $paginatedQueues = array_slice($group['queues'], $skip, self::ITEMS_PER_PAGE);

            $mappedQueues = array_map(function ($q) {
                $fullTicket = (string) ($q->PreferredPrefix ?? '').(string) ($q->TicketNumber ?? '');
                $effectiveServiceName = ((int) $q->TransferredTicket) === 1 && $q->TransferredServiceName
                    ? $q->TransferredServiceName
                    : $q->OriginalServiceName;

                $status = ((int) $q->Called) === 1 ? 'Called' : (((int) $q->Missed) === 1 ? 'Missed' : 'Waiting');

                $createdIso = $q->CreatedDateTime ? (new \Carbon\CarbonImmutable($q->CreatedDateTime, 'UTC'))->toISOString() : null;
                $calledIso = $q->CalledDateTime ? (new \Carbon\CarbonImmutable($q->CalledDateTime, 'UTC'))->toISOString() : null;

                return [
                    'QueueID' => (int) $q->QueueID,
                    'TicketNumber' => $fullTicket !== '' ? $fullTicket : null,
                    'ServiceName' => $effectiveServiceName ?: null,
                    'ServiceID' => ((int) $q->TransferredTicket) === 1 ? (int) $q->TransferredServiceID : (int) $q->ServiceID,
                    'Status' => $status,
                    'CreatedDateTime' => $createdIso,
                    'CalledDateTime' => $calledIso,
                ];
            }, $paginatedQueues);

            $serviceGroups[] = [
                'serviceId' => $group['serviceId'],
                'serviceName' => $group['serviceName'],
                'totalCount' => $group['totalCount'],
                'waitingCount' => $group['waitingCount'],
                'calledCount' => $group['calledCount'],
                'totalPages' => $totalPages,
                'currentPage' => $currentPage,
                'queues' => $mappedQueues,
            ];
        }

        $totalCount = 0;
        foreach ($serviceMetadata as $meta) {
            $totalCount += (int) $meta->totalCount;
        }

        return response()->json([
            'status' => 'success',
            'usersID' => $usersID ? (int) $usersID : 0,
            'counterID' => $counterIdNum,
            'totalQueue' => $totalQueue,
            'served' => $served,
            'avgTimeMinutes' => $avgTimeMinutes,
            'serviceGroups' => $serviceGroups,
            'pagination' => [
                'currentPage' => max(1, $page),
                'totalCount' => $totalCount,
                'itemsPerPage' => self::ITEMS_PER_PAGE,
            ],
        ]);
    }
}
