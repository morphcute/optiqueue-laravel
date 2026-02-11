<?php

namespace App\Services;

use App\Models\Call;
use App\Models\Queue;
use App\Models\StudentTicket;
use App\Support\ManilaTime;

class TicketStatusService
{
    public function getCorrectTicketStatus(int $queueId): ?string
    {
        $queue = Queue::query()->find($queueId);
        if (!$queue) {
            return null;
        }

        if ($queue->canceled_by_user) {
            return 'canceled';
        }

        if ($queue->missed || $queue->was_no_show) {
            return 'no_show';
        }

        [$startUtc] = ManilaTime::dayBoundsUtc();
        if ($queue->created_datetime && $queue->created_datetime->lt($startUtc)) {
            return $queue->called ? 'completed' : 'no_show';
        }

        if ($queue->called) {
            $latestCall = Call::query()
                ->where('queue_id', $queueId)
                ->orderByDesc('id')
                ->first();

            if (!$latestCall) {
                return 'serving';
            }

            $latestForCounter = Call::query()
                ->where('counter_id', $latestCall->counter_id)
                ->orderByDesc('id')
                ->first();

            if ($latestForCounter && (int) $latestForCounter->queue_id !== $queueId) {
                return 'completed';
            }

            return 'serving';
        }

        return 'waiting';
    }

    public function waitingAheadForQueue(Queue $queue): int
    {
        $effectiveServiceId = $queue->transferred_ticket ? ($queue->transferred_service_id ?: $queue->service_id) : $queue->service_id;

        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();

        return Queue::query()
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
    }

    /**
     * @return array{status: string, waiting: int}|null
     */
    public function updateStudentTicketStatus(int $studentTicketId): ?array
    {
        $ticket = StudentTicket::query()->with('queue')->find($studentTicketId);
        if (!$ticket || !$ticket->queue) {
            return null;
        }

        $newStatus = $this->getCorrectTicketStatus((int) $ticket->queue_id);
        if (!$newStatus) {
            return null;
        }

        $waiting = 0;
        if ($newStatus === 'waiting') {
            $waiting = $this->waitingAheadForQueue($ticket->queue);
        }

        if ($ticket->status !== $newStatus) {
            StudentTicket::query()->whereKey($studentTicketId)->update([
                'status' => $newStatus,
            ]);
        }

        return ['status' => $newStatus, 'waiting' => $waiting];
    }
}
