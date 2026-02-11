<?php

namespace App\Http\Controllers\Api;

use App\Models\Call;
use App\Models\Department;
use App\Models\Queue;
use App\Support\ManilaTime;
use Illuminate\Http\JsonResponse;

class PublicQueueStatusController
{
    public function __invoke(): JsonResponse
    {
        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();

        $departments = Department::query()
            ->with(['services' => function ($q) {
                $q->select(['id', 'department_id', 'name', 'prefix']);
            }])
            ->orderBy('name')
            ->get();

        $departmentsWithQueues = $departments->map(function (Department $dept) use ($startUtc, $endUtc) {
            $servicesWithQueues = $dept->services->map(function ($service) use ($startUtc, $endUtc) {
                $serviceId = $service->id;
                $servicePrefix = $service->prefix;

                $waitingTicketsRows = Queue::query()
                    ->whereBetween('created_datetime', [$startUtc, $endUtc])
                    ->where('called', false)
                    ->where('missed', false)
                    ->where('canceled_by_user', false)
                    ->where(function ($q) use ($serviceId) {
                        $q->where(function ($q2) use ($serviceId) {
                            $q2->where('transferred_ticket', false)->where('service_id', $serviceId);
                        })->orWhere(function ($q2) use ($serviceId) {
                            $q2->where('transferred_ticket', true)->where('transferred_service_id', $serviceId);
                        });
                    })
                    ->orderBy('created_datetime')
                    ->limit(10)
                    ->get(['ticket_number', 'preferred_prefix']);

                $nowServing = Queue::query()
                    ->whereBetween('created_datetime', [$startUtc, $endUtc])
                    ->where('called', true)
                    ->where('missed', false)
                    ->where(function ($q) use ($serviceId) {
                        $q->where(function ($q2) use ($serviceId) {
                            $q2->where('transferred_ticket', false)->where('service_id', $serviceId);
                        })->orWhere(function ($q2) use ($serviceId) {
                            $q2->where('transferred_ticket', true)->where('transferred_service_id', $serviceId);
                        });
                    })
                    ->orderByDesc('created_datetime')
                    ->first(['id', 'ticket_number', 'preferred_prefix']);

                $nowServingCallId = null;
                if ($nowServing) {
                    $latestCall = Call::query()
                        ->where('queue_id', $nowServing->id)
                        ->orderByDesc('id')
                        ->first(['id']);
                    $nowServingCallId = $latestCall?->id;
                }

                $totalWaiting = Queue::query()
                    ->whereBetween('created_datetime', [$startUtc, $endUtc])
                    ->where('called', false)
                    ->where('missed', false)
                    ->where('canceled_by_user', false)
                    ->where(function ($q) use ($serviceId) {
                        $q->where(function ($q2) use ($serviceId) {
                            $q2->where('transferred_ticket', false)->where('service_id', $serviceId);
                        })->orWhere(function ($q2) use ($serviceId) {
                            $q2->where('transferred_ticket', true)->where('transferred_service_id', $serviceId);
                        });
                    })
                    ->count();

                $totalServed = Queue::query()
                    ->whereBetween('created_datetime', [$startUtc, $endUtc])
                    ->where('called', true)
                    ->where('missed', false)
                    ->where(function ($q) use ($serviceId) {
                        $q->where(function ($q2) use ($serviceId) {
                            $q2->where('transferred_ticket', false)->where('service_id', $serviceId);
                        })->orWhere(function ($q2) use ($serviceId) {
                            $q2->where('transferred_ticket', true)->where('transferred_service_id', $serviceId);
                        });
                    })
                    ->count();

                return [
                    'serviceId' => $serviceId,
                    'serviceName' => $service->name,
                    'prefix' => $servicePrefix,
                    'nowServing' => $nowServing
                        ? $this->formatTicketNumber($nowServing->ticket_number, $nowServing->preferred_prefix ?: $servicePrefix)
                        : null,
                    'nowServingCallId' => $nowServingCallId,
                    'waitingTickets' => $waitingTicketsRows
                        ->map(fn ($t) => $this->formatTicketNumber($t->ticket_number, $t->preferred_prefix ?: $servicePrefix))
                        ->values()
                        ->all(),
                    'totalWaiting' => $totalWaiting,
                    'totalServed' => $totalServed,
                ];
            })->values()->all();

            return [
                'departmentId' => $dept->id,
                'departmentName' => $dept->name,
                'services' => $servicesWithQueues,
            ];
        })->values()->all();

        return response()->json([
            'status' => 'success',
            'departments' => $departmentsWithQueues,
            'timestamp' => ManilaTime::now()->toDateTimeString(),
        ], 200, [
            'Cache-Control' => 'no-store',
        ]);
    }

    private function formatTicketNumber(string|int $ticketNumber, string $prefix): string
    {
        $numericPart = preg_replace('/[^0-9]/', '', (string) $ticketNumber) ?? '';
        return $prefix.str_pad($numericPart, 3, '0', STR_PAD_LEFT);
    }
}

