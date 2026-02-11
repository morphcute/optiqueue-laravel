<?php

namespace App\Http\Controllers\Api;

use App\Models\Department;
use App\Models\Queue;
use App\Support\ManilaTime;
use Illuminate\Http\JsonResponse;

class QueueDepartmentTicketsController
{
    public function __invoke(): JsonResponse
    {
        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();

        $departments = Department::query()
            ->with(['services' => function ($q) {
                $q->select(['id', 'department_id', 'name', 'prefix']);
                $q->orderBy('name');
            }])
            ->orderBy('name')
            ->get();

        $departmentTickets = [];

        foreach ($departments as $dept) {
            $deptName = strtoupper((string) $dept->name);
            $departmentTickets[$deptName] = [];

            foreach ($dept->services as $service) {
                $serviceId = (int) $service->id;
                $prefix = (string) $service->prefix;

                $rows = Queue::query()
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
                    ->limit(3)
                    ->get(['ticket_number', 'preferred_prefix']);

                $list = $rows
                    ->map(fn ($t) => $this->formatTicketNumber($t->ticket_number, (string) ($t->preferred_prefix ?: $prefix)))
                    ->values()
                    ->all();

                if (!empty($list)) {
                     foreach ($list as $ticket) {
                         $departmentTickets[$deptName][] = $ticket;
                     }
                }
            }
            
            // If the user wants to see "DEPARTMENT NAME" as the header, and then a list of tickets
            // from ALL services under that department, this logic is correct.
            // However, the previous logic (limiting to 5) might be too restrictive if there are many active tickets.
            // Let's remove the slice for now or increase it, but keep the logic that if a department has NO tickets, it is hidden.
            
            if (empty($departmentTickets[$deptName])) {
                 unset($departmentTickets[$deptName]);
            } else {
                 // Ensure uniqueness just in case, and re-index
                 $departmentTickets[$deptName] = array_values(array_unique($departmentTickets[$deptName]));
            }
        }

        return response()->json([
            'status' => 'success',
            'tickets' => $departmentTickets,
        ], 200, [
            'Cache-Control' => 'no-store, max-age=0',
        ]);
    }

    private function formatTicketNumber(string|int $ticketNumber, string $prefix): string
    {
        $numericPart = preg_replace('/[^0-9]/', '', (string) $ticketNumber) ?? '';
        return $prefix.str_pad($numericPart, 3, '0', STR_PAD_LEFT);
    }
}
