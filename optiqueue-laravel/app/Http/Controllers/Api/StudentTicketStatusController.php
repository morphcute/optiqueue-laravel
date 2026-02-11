<?php

namespace App\Http\Controllers\Api;

use App\Models\Queue;
use App\Models\StudentTicket;
use App\Services\TicketStatusService;
use App\Support\ManilaTime;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudentTicketStatusController
{
    public function __invoke(Request $request, TicketStatusService $statusService): JsonResponse
    {
        $ticketIdParam = $request->query('ticketId');
        $ticketIdsParam = $request->query('ticketIds');

        if (!$ticketIdParam && !$ticketIdsParam) {
            return response()->json(['status' => 'error', 'message' => 'ticketId or ticketIds is required'], 400);
        }

        if ($ticketIdParam && !$ticketIdsParam) {
            $ticketId = (int) $ticketIdParam;

            $ticket = StudentTicket::query()->with('queue')->find($ticketId);
            if (!$ticket) {
                return response()->json(['status' => 'error', 'message' => 'Ticket not found'], 404);
            }

            $statusResult = $statusService->updateStudentTicketStatus($ticketId);

            $totalWaiting = 0;
            if ($ticket->queue) {
                [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();
                $queue = $ticket->queue;
                $effectiveServiceId = $queue->transferred_ticket
                    ? ($queue->transferred_service_id ?: $queue->service_id)
                    : $queue->service_id;

                $totalInService = Queue::query()
                    ->whereBetween('created_datetime', [$startUtc, $endUtc])
                    ->where('called', false)
                    ->where('missed', false)
                    ->where('canceled_by_user', false)
                    ->where(function ($q) use ($effectiveServiceId) {
                        $q->where(function ($q2) use ($effectiveServiceId) {
                            $q2->where('transferred_ticket', false)->where('service_id', $effectiveServiceId);
                        })->orWhere(function ($q2) use ($effectiveServiceId) {
                            $q2->where('transferred_ticket', true)->where('transferred_service_id', $effectiveServiceId);
                        });
                    })
                    ->count();

                $totalWaiting = max($totalInService - 1, 0);
            }

            $prefix = (string) ($ticket->queue?->preferred_prefix ?? '');
            $rawNumber = (string) ($ticket->ticket_number ?? '');
            $ticketNumber = $rawNumber;
            if ($prefix !== '' && $rawNumber !== '' && preg_match('/^\d+$/', $rawNumber)) {
                $ticketNumber = $prefix.$rawNumber;
            }

            $waitingAhead = (int) ($statusResult['waiting'] ?? 0);
            $position = ($statusResult['status'] ?? $ticket->status) === 'waiting'
                ? ($waitingAhead + 1)
                : (int) ($ticket->position ?? 0);

            return response()->json([
                'status' => 'success',
                'ticketId' => $ticket->id,
                'ticketNumber' => $ticketNumber,
                'departmentName' => $ticket->department_name,
                'serviceName' => $ticket->service_name,
                'totalWaiting' => $totalWaiting,
                'position' => $position,
                'waitingAhead' => $waitingAhead,
                'createdAt' => $ticket->created_at?->toISOString(),
                'ticketStatus' => $statusResult['status'] ?? $ticket->status,
            ]);
        }

        $ticketIds = [];
        if ($ticketIdsParam) {
            $ticketIds = array_values(array_filter(array_map('intval', explode(',', (string) $ticketIdsParam))));
        } elseif ($ticketIdParam) {
            $ticketIds = [(int) $ticketIdParam];
        }

        $tickets = StudentTicket::query()
            ->whereIn('id', $ticketIds)
            ->get(['id', 'position', 'status']);

        $ticketsById = $tickets->keyBy('id');

        $results = [];
        foreach ($ticketIds as $id) {
            $result = $statusService->updateStudentTicketStatus($id);
            if (!$result) {
                continue;
            }

            $status = (string) ($result['status'] ?? 'waiting');
            $waiting = (int) ($result['waiting'] ?? 0);
            $position = $status === 'waiting'
                ? ($waiting + 1)
                : (int) (($ticketsById[$id]->position ?? 0));

            $results[] = [
                'ticketId' => $id,
                'ticketStatus' => $status,
                'waiting' => $waiting,
                'position' => $position,
            ];
        }

        return response()->json([
            'status' => 'success',
            'results' => $results,
        ]);
    }
}
