<?php

namespace App\Http\Controllers\Api;

use App\Models\Queue;
use App\Support\ManilaTime;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QueueTicketSearchController
{
    public function __invoke(Request $request): JsonResponse
    {
        $ticket = (string) $request->query('ticket', '');
        $ticket = strtoupper(trim($ticket));

        if ($ticket === '') {
            return response()->json(['status' => 'error', 'message' => 'Missing ticket parameter'], 400);
        }

        if (!preg_match('/^([A-Z]+)(\d+)$/', $ticket, $m)) {
            return response()->json(['status' => 'error', 'message' => 'Invalid ticket format'], 400);
        }

        $prefix = $m[1];
        $numericPart = ltrim($m[2], '0');
        if ($numericPart === '') {
            $numericPart = '0';
        }

        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();

        $queue = Queue::query()
            ->with([
                'service.department:id,name',
                'transferredService.department:id,name',
            ])
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->where('preferred_prefix', $prefix)
            ->where('ticket_number', $numericPart)
            ->first();

        if (!$queue) {
            return response()->json(['status' => 'error', 'message' => 'Ticket not found for today'], 404);
        }

        $fullTicketNumber = ($queue->preferred_prefix ?? '').($queue->ticket_number ?? '');
        $effectiveServiceId = $queue->transferred_ticket
            ? ((int) ($queue->transferred_service_id ?: $queue->service_id))
            : (int) $queue->service_id;

        $serviceName = $queue->transferred_ticket && $queue->transferredService
            ? $queue->transferredService->name
            : $queue->service?->name;

        $departmentName = $queue->transferred_ticket && $queue->transferredService?->department
            ? $queue->transferredService->department->name
            : $queue->service?->department?->name;

        return response()->json([
            'status' => 'success',
            'ticket' => [
                'QueueID' => (int) $queue->id,
                'TicketNumber' => $fullTicketNumber,
                'ServiceID' => (int) $queue->service_id,
                'EffectiveServiceID' => $effectiveServiceId,
                'ServiceName' => $serviceName ?? '',
                'DepartmentName' => $departmentName ?? '',
                'Called' => (bool) $queue->called,
                'Missed' => (bool) $queue->missed,
                'TransferredServiceID' => $queue->transferred_service_id ? (int) $queue->transferred_service_id : null,
                'TransferredTicket' => (bool) $queue->transferred_ticket,
                'CreatedDateTime' => $queue->created_datetime?->toISOString(),
            ],
        ], 200, [
            'Cache-Control' => 'no-store, no-cache, must-revalidate',
        ]);
    }
}

