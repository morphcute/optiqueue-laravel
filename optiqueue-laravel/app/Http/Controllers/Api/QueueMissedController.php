<?php

namespace App\Http\Controllers\Api;

use App\Models\Queue;
use App\Models\StudentTicket;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QueueMissedController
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
                $queue = Queue::query()->lockForUpdate()->find($queueIdNum);
                if (!$queue) {
                    throw new \RuntimeException('Queue not found');
                }

                $queue->update([
                    'missed' => true,
                    'was_no_show' => true,
                ]);

                StudentTicket::query()
                    ->where('queue_id', $queue->id)
                    ->update([
                        'status' => 'no_show',
                        'completed_at' => now('UTC'),
                    ]);

                if ($queue->user_id) {
                    $user = User::query()->lockForUpdate()->find($queue->user_id);
                    if ($user) {
                        $newNoShows = ((int) ($user->total_no_shows ?? 0)) + 1;

                        $updates = [
                            'total_no_shows' => $newNoShows,
                        ];

                        $banDays = null;
                        $banReason = null;
                        if ($newNoShows >= 3 && $newNoShows < 7) {
                            $banDays = 1;
                            $banReason = 'Multiple no-shows (3+)';
                        } elseif ($newNoShows >= 7 && $newNoShows < 10) {
                            $banDays = 3;
                            $banReason = 'Multiple no-shows (7+)';
                        } elseif ($newNoShows >= 10) {
                            $banDays = 7;
                            $banReason = 'Excessive no-shows (10+)';
                        }

                        if ($banDays !== null && $banReason !== null) {
                            $candidateUntil = now('UTC')->addDays($banDays);
                            $keepExisting = (bool) $user->is_suspended
                                && $user->suspended_until
                                && $user->suspended_until->gt($candidateUntil);

                            if (!$keepExisting) {
                                $updates['is_suspended'] = true;
                                $updates['suspended_until'] = $candidateUntil;
                                $updates['suspension_reason'] = $banReason;
                            }
                        }

                        $user->update($updates);
                    }
                }
            });

            return response()->json(['status' => 'success', 'message' => 'Ticket marked as missed and no-show recorded']);
        } catch (\Throwable) {
            return response()->json(['status' => 'error', 'message' => 'Failed to mark as missed'], 500);
        }
    }
}
