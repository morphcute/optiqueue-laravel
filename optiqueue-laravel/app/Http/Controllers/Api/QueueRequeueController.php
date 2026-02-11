<?php

namespace App\Http\Controllers\Api;

use App\Models\Queue;
use App\Models\StudentTicket;
use App\Support\ManilaTime;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

class QueueRequeueController
{
    public function __invoke(Request $request): JsonResponse
    {
        $queueIdRaw = $request->input('queueId') ?? $request->input('queueid');
        $queueId = filter_var($queueIdRaw, FILTER_VALIDATE_INT);
        if ($queueId === false) {
            return response()->json(['status' => 'error', 'message' => 'Missing QueueID'], 400);
        }

        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();
        $nowUtc = now('UTC');

        try {
            DB::transaction(function () use ($queueId, $startUtc, $endUtc, $nowUtc) {
                $queue = Queue::query()->lockForUpdate()->find($queueId);
                if (!$queue) {
                    abort(404, 'Ticket not found');
                }

                $serviceId = (int) $queue->service_id;

                $lastTicket = Queue::query()
                    ->whereBetween('created_datetime', [$startUtc, $endUtc])
                    ->where('service_id', $serviceId)
                    ->where('called', false)
                    ->where('missed', false)
                    ->where('canceled_by_user', false)
                    ->whereKeyNot($queueId)
                    ->orderByDesc('created_datetime')
                    ->lockForUpdate()
                    ->first();

                $baseTime = $lastTicket?->created_datetime ?? $nowUtc;
                if ($baseTime->lt($nowUtc)) {
                    $baseTime = $nowUtc;
                }

                $newCreatedTime = $baseTime->copy()->addMinutes(5);

                $queue->update([
                    'called' => false,
                    'missed' => false,
                    'created_datetime' => $newCreatedTime,
                ]);

                StudentTicket::query()
                    ->where('queue_id', $queueId)
                    ->update(['status' => 'waiting']);
            });
        } catch (\Throwable $e) {
            if ($e instanceof HttpExceptionInterface) {
                $status = $e->getStatusCode();
                $message = $status === 404 ? 'Ticket not found' : ($e->getMessage() ?: 'Failed to re-queue ticket');

                return response()->json(['status' => 'error', 'message' => $message], $status);
            }

            return response()->json(['status' => 'error', 'message' => 'Failed to re-queue ticket'], 500);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Ticket re-queued (+5 mins from last)',
        ]);
    }
}
