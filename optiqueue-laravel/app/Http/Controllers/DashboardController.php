<?php

namespace App\Http\Controllers;

use App\Models\Call;
use App\Models\Counter;
use App\Models\Queue;
use App\Models\Service;
use App\Support\ManilaTime;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        $user = $request->user();
        if (($user?->role ?? '') === 'Student') {
            return redirect('/student/dashboard');
        }

        $departmentId = null;
        $departmentName = null;

        $assignedCounterId = $user?->assigned_counter_id;
        if ($assignedCounterId) {
            $counter = Counter::query()->find($assignedCounterId);
            if ($counter) {
                $serviceId = $counter->assigned_service_id
                    ?? $counter->assigned_service1_id
                    ?? $counter->assigned_service2_id
                    ?? $counter->assigned_service3_id
                    ?? $counter->assigned_service4_id;

                if ($serviceId) {
                    $service = Service::query()
                        ->with('department:id,name')
                        ->find($serviceId);

                    if ($service) {
                        $departmentId = $service->department_id;
                        $departmentName = $service->department?->name;
                    }
                }
            }
        }

        $serviceIds = null;
        if ($departmentId) {
            $serviceIds = Service::query()
                ->where('department_id', $departmentId)
                ->pluck('id')
                ->all();
        }

        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();
        $now = ManilaTime::now();

        $queueBase = Queue::query()
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->where('canceled_by_user', false);

        if (is_array($serviceIds) && count($serviceIds) > 0) {
            $queueBase->where(function ($q) use ($serviceIds) {
                $q->where(function ($q2) use ($serviceIds) {
                    $q2->where('transferred_ticket', false)->whereIn('service_id', $serviceIds);
                })->orWhere(function ($q2) use ($serviceIds) {
                    $q2->where('transferred_ticket', true)->whereIn('transferred_service_id', $serviceIds);
                });
            });
        }

        $todayQueued = (clone $queueBase)
            ->where('missed', false)
            ->count();

        $activeQueue = (clone $queueBase)
            ->where('called', false)
            ->where('missed', false)
            ->count();

        $todayServed = (clone $queueBase)
            ->where('called', true)
            ->where('missed', false)
            ->count();

        $todayMissed = (clone $queueBase)
            ->where('missed', true)
            ->count();

        $totalServedQuery = Queue::query()
            ->where('called', true)
            ->where('missed', false);

        if (is_array($serviceIds) && count($serviceIds) > 0) {
            $totalServedQuery->where(function ($q) use ($serviceIds) {
                $q->where(function ($q2) use ($serviceIds) {
                    $q2->where('transferred_ticket', false)->whereIn('service_id', $serviceIds);
                })->orWhere(function ($q2) use ($serviceIds) {
                    $q2->where('transferred_ticket', true)->whereIn('transferred_service_id', $serviceIds);
                });
            });
        }

        $totalServed = $totalServedQuery->count();

        $callsQuery = Call::query()
            ->whereBetween('called_datetime', [$startUtc, $endUtc]);

        if (is_array($serviceIds) && count($serviceIds) > 0) {
            $callsQuery->whereHas('queue', function ($q) use ($serviceIds) {
                $q->where(function ($q2) use ($serviceIds) {
                    $q2->where(function ($q3) use ($serviceIds) {
                        $q3->where('transferred_ticket', false)->whereIn('service_id', $serviceIds);
                    })->orWhere(function ($q3) use ($serviceIds) {
                        $q3->where('transferred_ticket', true)->whereIn('transferred_service_id', $serviceIds);
                    });
                });
            });
        }

        $calls = $callsQuery
            ->with(['queue' => function ($q) {
                $q->select(['id', 'created_datetime']);
            }])
            ->get(['called_datetime', 'queue_id']);

        $avgWaitMinutes = 0;
        $waitCount = 0;
        $waitTotalSeconds = 0;

        $hourCounts = [];
        foreach ($calls as $call) {
            if ($call->called_datetime) {
                $hour = $call->called_datetime->setTimezone('Asia/Manila')->hour;
                $hourCounts[$hour] = ($hourCounts[$hour] ?? 0) + 1;
            }

            $created = $call->queue?->created_datetime?->getTimestamp() ?? null;
            $called = $call->called_datetime?->getTimestamp() ?? null;
            if (!$created || !$called) {
                continue;
            }

            $waitSeconds = max($called - $created, 0);
            if ($waitSeconds > 1200) {
                continue;
            }

            $waitTotalSeconds += $waitSeconds;
            $waitCount++;
        }

        if ($waitCount > 0) {
            $avgWaitMinutes = (int) round(($waitTotalSeconds / $waitCount) / 60);
        }

        $peakHour = 'N/A';
        if (count($hourCounts) > 0) {
            $maxCalls = 0;
            $peak = 0;
            foreach ($hourCounts as $hour => $count) {
                if ($count > $maxCalls) {
                    $maxCalls = $count;
                    $peak = (int) $hour;
                }
            }

            $formatHour = function (int $h): string {
                if ($h === 0) {
                    return '12 AM';
                }
                if ($h === 12) {
                    return '12 PM';
                }
                if ($h < 12) {
                    return "{$h} AM";
                }
                return ($h - 12).' PM';
            };

            $startHour = $peak;
            $endHour = min($peak + 2, 23);
            $peakHour = $formatHour($startHour).'-'.$formatHour($endHour);
        }

        return Inertia::render('Dashboard', [
            'stats' => [
                'todayQueued' => $todayQueued,
                'todayMissed' => $todayMissed,
                'todayServed' => $todayServed,
                'totalServed' => $totalServed,
                'activeQueue' => $activeQueue,
                'avgWaitTime' => $avgWaitMinutes,
                'peakHour' => $peakHour,
                'asOf' => $now->toISOString(),
                'departmentId' => $departmentId,
                'departmentName' => $departmentName,
            ],
            'userDept' => $departmentId
                ? [
                    'userId' => $user?->id,
                    'userName' => $user?->name,
                    'departmentId' => $departmentId,
                    'departmentName' => $departmentName ?? 'Unknown Department',
                ]
                : null,
        ]);
    }
}
