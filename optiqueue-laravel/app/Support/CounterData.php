<?php

namespace App\Support;

use App\Models\Call;
use App\Models\Counter;
use App\Models\Service;
use Illuminate\Support\Facades\DB;

class CounterData
{
    public static function assignedServices(Counter $counter): array
    {
        $assignedIds = $counter->assignedServiceIds();
        if (count($assignedIds) === 0) {
            return [];
        }

        $services = Service::query()
            ->whereIn('id', $assignedIds)
            ->orderBy('id')
            ->get(['id', 'name']);

        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();

        $queueCounts = DB::table('queues as q')
            ->join('services as s', DB::raw('COALESCE(NULLIF(q.transferred_service_id, 0), q.service_id)'), '=', 's.id')
            ->whereBetween('q.created_datetime', [$startUtc, $endUtc])
            ->where('q.called', 0)
            ->where('q.missed', 0)
            ->where('q.canceled_by_user', 0)
            ->where('s.status', 'Active')
            ->whereIn(DB::raw('COALESCE(NULLIF(q.transferred_service_id, 0), q.service_id)'), $assignedIds)
            ->groupBy('serviceId')
            ->get([
                DB::raw('COALESCE(NULLIF(q.transferred_service_id, 0), q.service_id) as serviceId'),
                DB::raw('COUNT(*) as queueCount'),
            ])
            ->mapWithKeys(fn ($row) => [(int) $row->serviceId => (int) $row->queueCount])
            ->all();

        return $services
            ->map(fn (Service $s) => [
                'id' => (int) $s->id,
                'name' => (string) $s->name,
                'queueCount' => (int) ($queueCounts[(int) $s->id] ?? 0),
            ])
            ->values()
            ->all();
    }

    public static function queueStats(Counter $counter, ?int $serviceId = null): array
    {
        $serviceIds = $counter->assignedServiceIds();
        if (count($serviceIds) === 0) {
            return [
                'totalQueue' => 0,
                'served' => 0,
                'avgServiceTime' => 0,
                'nextTickets' => [],
                'throughputHistory' => [],
            ];
        }

        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();

        $effectiveServiceIds = $serviceId ? [$serviceId] : $serviceIds;

        $totalQueue = DB::table('queues as q')
            ->whereBetween('q.created_datetime', [$startUtc, $endUtc])
            ->where('q.called', 0)
            ->where('q.missed', 0)
            ->where('q.canceled_by_user', 0)
            ->where(function ($q) use ($effectiveServiceIds) {
                $q->where(function ($q2) use ($effectiveServiceIds) {
                    $q2->where('q.transferred_ticket', 0)->whereIn('q.service_id', $effectiveServiceIds);
                })->orWhere(function ($q2) use ($effectiveServiceIds) {
                    $q2->where('q.transferred_ticket', 1)->whereIn('q.transferred_service_id', $effectiveServiceIds);
                });
            })
            ->count();

        $served = DB::table('queues as q')
            ->whereBetween('q.created_datetime', [$startUtc, $endUtc])
            ->where('q.called', 1)
            ->where(function ($q) use ($effectiveServiceIds) {
                $q->where(function ($q2) use ($effectiveServiceIds) {
                    $q2->where('q.transferred_ticket', 0)->whereIn('q.service_id', $effectiveServiceIds);
                })->orWhere(function ($q2) use ($effectiveServiceIds) {
                    $q2->where('q.transferred_ticket', 1)->whereIn('q.transferred_service_id', $effectiveServiceIds);
                });
            })
            ->count();

        $servedCalls = Call::query()
            ->where('counter_id', (int) $counter->id)
            ->whereBetween('called_datetime', [$startUtc, $endUtc])
            ->with(['queue' => function ($q) {
                $q->select(['id', 'created_datetime']);
            }])
            ->get(['id', 'called_datetime', 'queue_id']);

        $avgServiceTimeSeconds = 0;
        if ($servedCalls->count() > 0) {
            $validWaitTimes = [];
            foreach ($servedCalls as $call) {
                $created = $call->queue?->created_datetime?->getTimestamp() ?? 0;
                $called = $call->called_datetime?->getTimestamp() ?? 0;
                $waitTimeSeconds = max($called - $created, 0);
                
                // Exclude AFK cases (wait time > 20 minutes = 1200 seconds)
                if ($waitTimeSeconds <= 1200) { // 20 minutes * 60 seconds
                    $validWaitTimes[] = $waitTimeSeconds;
                }
            }
            
            if (count($validWaitTimes) > 0) {
                $totalSeconds = array_sum($validWaitTimes);
                $avgServiceTimeSeconds = (int) round($totalSeconds / count($validWaitTimes));
            }
        }

        $nextTicketsRows = DB::table('queues as q')
            ->whereBetween('q.created_datetime', [$startUtc, $endUtc])
            ->where('q.called', 0)
            ->where('q.missed', 0)
            ->where('q.canceled_by_user', 0)
            ->where(function ($q) use ($effectiveServiceIds) {
                $q->where(function ($q2) use ($effectiveServiceIds) {
                    $q2->where('q.transferred_ticket', 0)->whereIn('q.service_id', $effectiveServiceIds);
                })->orWhere(function ($q2) use ($effectiveServiceIds) {
                    $q2->where('q.transferred_ticket', 1)->whereIn('q.transferred_service_id', $effectiveServiceIds);
                });
            })
            ->orderBy('q.created_datetime')
            ->limit(10)
            ->get(['q.ticket_number', 'q.preferred_prefix']);

        $nextTickets = $nextTicketsRows
            ->map(fn ($t) => (string) ($t->preferred_prefix ?? '').(string) ($t->ticket_number ?? ''))
            ->filter(fn (string $s) => $s !== '')
            ->values()
            ->all();

        $nowManila = ManilaTime::now();
        $fiveHoursAgoUtc = $nowManila->subHours(5)->setTimezone('UTC');

        $history = [];
        for ($i = 4; $i >= 0; $i--) {
            $label = $nowManila->subHours($i)->format('g A');
            $history[$label] = 0;
        }

        $recentCalls = Call::query()
            ->where('counter_id', (int) $counter->id)
            ->where('called_datetime', '>=', $fiveHoursAgoUtc)
            ->get(['called_datetime']);

        foreach ($recentCalls as $call) {
            $label = $call->called_datetime?->setTimezone('Asia/Manila')->format('g A');
            if ($label && array_key_exists($label, $history)) {
                $history[$label] = $history[$label] + 1;
            }
        }

        $throughputHistory = [];
        foreach ($history as $time => $count) {
            $throughputHistory[] = ['time' => $time, 'count' => $count];
        }

        return [
            'totalQueue' => $totalQueue,
            'served' => $served,
            'avgServiceTime' => $avgServiceTimeSeconds,
            'nextTickets' => $nextTickets,
            'throughputHistory' => $throughputHistory,
        ];
    }
}

