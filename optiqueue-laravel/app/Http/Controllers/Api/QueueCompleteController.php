<?php

namespace App\Http\Controllers\Api;

use App\Models\Queue;
use App\Models\StudentTicket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QueueCompleteController
{
    public function __invoke(Request $request): JsonResponse
    {
        $queueid = $request->input('queueid') ?? $request->query('queueid');
        if ($queueid === null || $queueid === '') {
            return response()->json(['status' => 'error', 'message' => 'queueid is required'], 400);
        }

        $queueIdNum = filter_var($queueid, FILTER_VALIDATE_INT);
        if ($queueIdNum === false) {
            return response()->json(['status' => 'error', 'message' => 'Invalid queueid'], 400);
        }

        try {
            DB::transaction(function () use ($queueIdNum) {
                $queue = Queue::query()->find($queueIdNum);
                if (!$queue) {
                    throw new \RuntimeException('Queue not found');
                }

                if (!$queue->called || $queue->missed) {
                    throw new \RuntimeException('Cannot complete: ticket is not in a callable state');
                }

                StudentTicket::query()
                    ->where('queue_id', $queue->id)
                    ->update([
                        'status' => 'completed',
                        'completed_at' => now('UTC'),
                    ]);
            });

            return response()->json(['status' => 'success', 'message' => 'Ticket marked as completed']);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage() ?: 'Internal server error',
            ], 500);
        }
    }
}

