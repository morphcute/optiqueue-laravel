<?php

namespace App\Http\Controllers\Api;

use App\Models\Call;
use App\Models\Queue;
use App\Support\ManilaTime;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QueueCallAgainController
{
    public function __invoke(Request $request): JsonResponse
    {
        $queueid = $request->input('queueid') ?? $request->query('queueid');
        $counterid = $request->input('counterid') ?? $request->query('counterid');
        $usersID = $request->input('usersID') ?? $request->query('usersID');

        $queueIdNum = filter_var($queueid, FILTER_VALIDATE_INT);
        $counterIdNum = filter_var($counterid, FILTER_VALIDATE_INT);
        $usersIdNum = filter_var($usersID, FILTER_VALIDATE_INT);

        if ($queueIdNum === false || $counterIdNum === false || $usersIdNum === false) {
            return response()->json(['status' => 'error', 'message' => 'Invalid queueid/counterid/usersID'], 400);
        }

        $queue = Queue::query()->find($queueIdNum);
        if (!$queue) {
            return response()->json(['status' => 'error', 'message' => 'Queue not found'], 404);
        }

        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();

        if (!$queue->created_datetime || $queue->created_datetime->lt($startUtc) || $queue->created_datetime->gt($endUtc)) {
            return response()->json(['status' => 'error', 'message' => 'Ticket is not from today'], 400);
        }

        if ($queue->missed) {
            return response()->json(['status' => 'error', 'message' => 'Ticket is missed'], 400);
        }

        if (!$queue->called) {
            return response()->json(['status' => 'error', 'message' => 'Ticket has not been called yet'], 400);
        }

        Call::query()->create([
            'queue_id' => $queue->id,
            'counter_id' => $counterIdNum,
            'user_id' => $usersIdNum,
            'called_datetime' => now('UTC'),
        ]);

        $callCount = Call::query()
            ->where('queue_id', $queue->id)
            ->whereBetween('called_datetime', [$startUtc, $endUtc])
            ->count();

        $prefix = $queue->preferred_prefix ?? '';
        $ticketNumber = (string) ($queue->ticket_number ?? '');
        $fullTicketNumber = $prefix.$ticketNumber;
        $effectiveServiceId = $queue->transferred_ticket ? ($queue->transferred_service_id ?: $queue->service_id) : $queue->service_id;

        return response()->json([
            'status' => 'success',
            'message' => 'Ticket recalled',
            'TicketNumber' => $ticketNumber,
            'Prefix' => $prefix,
            'FullTicketNumber' => $fullTicketNumber,
            'EffectiveServiceID' => (int) $effectiveServiceId,
            'callCount' => $callCount,
        ]);
    }
}

