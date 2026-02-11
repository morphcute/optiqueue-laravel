<?php

namespace App\Http\Controllers\Api;

use App\Models\Queue;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QueueTransferController
{
    public function __invoke(Request $request): JsonResponse
    {
        $ticketNumber = trim((string) $request->input('ticketNumber', $request->query('ticketNumber', '')));
        $prefix = trim((string) $request->input('prefix', $request->query('prefix', '')));
        $targetServiceID = $request->input('targetServiceID', $request->query('targetServiceID'));

        $targetServiceIdNum = filter_var($targetServiceID, FILTER_VALIDATE_INT);
        if ($ticketNumber === '' || $prefix === '' || $targetServiceIdNum === false) {
            return response()->json(['status' => 'error', 'message' => 'Missing or invalid parameters'], 400);
        }

        $queue = Queue::query()
            ->where('ticket_number', $ticketNumber)
            ->where('preferred_prefix', $prefix)
            ->where('called', true)
            ->where('missed', false)
            ->first();

        if (!$queue) {
            return response()->json(['status' => 'error', 'message' => 'Ticket not found or already processed'], 404);
        }

        $originalService = Service::query()->find($queue->service_id);
        $originalPrefix = $originalService?->prefix ?: $prefix;

        try {
            $queue->update([
                'transferred_service_id' => (int) $targetServiceIdNum,
                'transferred_ticket' => true,
                'called' => false,
                'preferred_prefix' => $originalPrefix,
            ]);

            return response()->json(['status' => 'success', 'message' => 'Ticket transferred successfully']);
        } catch (\Throwable) {
            return response()->json(['status' => 'error', 'message' => 'Failed to transfer ticket'], 500);
        }
    }
}

