<?php

namespace App\Http\Controllers\Api;

use App\Models\QrScan;
use App\Models\Queue;
use App\Support\ManilaTime;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TicketStatusController
{
    public function __invoke(Request $request): JsonResponse
    {
        $token = (string) $request->query('token', '');

        if ($token === '') {
            return response()->json(['status' => 'error', 'message' => 'Missing token.'], 400);
        }

        $queue = Queue::query()
            ->with(['service.department', 'transferredService.department'])
            ->where('token', $token)
            ->first();

        if (!$queue) {
            return response()->json(['status' => 'error', 'message' => 'Ticket not found.'], 404);
        }

        $qr = QrScan::query()->where('token', $token)->first(['scanned', 'scanned_at']);

        $effectiveServiceId = $queue->transferred_ticket ? ($queue->transferred_service_id ?: $queue->service_id) : $queue->service_id;

        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();

        $waitingAhead = Queue::query()
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->where('called', false)
            ->where('missed', false)
            ->where('canceled_by_user', false)
            ->where('created_datetime', '<', $queue->created_datetime)
            ->where(function ($q) use ($effectiveServiceId) {
                $q->where(function ($q2) use ($effectiveServiceId) {
                    $q2->where('transferred_ticket', false)->where('service_id', $effectiveServiceId);
                })->orWhere(function ($q2) use ($effectiveServiceId) {
                    $q2->where('transferred_ticket', true)->where('transferred_service_id', $effectiveServiceId);
                });
            })
            ->count();

        $service = $queue->transferred_ticket ? ($queue->transferredService ?? $queue->service) : $queue->service;

        return response()->json([
            'status' => 'success',
            'ticket' => [
                'QueueID' => $queue->id,
                'TicketNumber' => $this->formatTicketNumber($queue->ticket_number, $queue->preferred_prefix),
                'ServiceName' => $service?->name ?? '',
                'DepartmentName' => $service?->department?->name ?? '',
                'Called' => $queue->called ? 1 : 0,
                'Missed' => $queue->missed ? 1 : 0,
                'canceled_by_user' => (bool) $queue->canceled_by_user,
                'CreatedDateTime' => $queue->created_datetime?->toISOString(),
                'waitingAhead' => $waitingAhead,
                'qrScanned' => (bool) ($qr?->scanned ?? false),
                'qrScannedAt' => $qr?->scanned_at?->toISOString(),
            ],
        ]);
    }

    private function formatTicketNumber(string|int $ticketNumber, string $prefix): string
    {
        $numericPart = preg_replace('/[^0-9]/', '', (string) $ticketNumber) ?? '';
        return $prefix.str_pad($numericPart, 3, '0', STR_PAD_LEFT);
    }
}

