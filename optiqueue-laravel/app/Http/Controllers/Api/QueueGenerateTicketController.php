<?php

namespace App\Http\Controllers\Api;

use App\Models\Customer;
use App\Models\QrScan;
use App\Models\Queue;
use App\Models\Service;
use App\Models\StudentTicket;
use App\Models\User;
use App\Support\DailyCredits;
use App\Support\ManilaTime;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QueueGenerateTicketController
{
    public function __invoke(Request $request): JsonResponse
    {
        $body = $request->all();

        $serviceid = $body['serviceid'] ?? null;
        $userId = $body['userId'] ?? null;

        if ($serviceid === null || $serviceid === '') {
            return response()->json(['status' => 'error', 'message' => 'Service ID (serviceid) is required'], 400);
        }

        $serviceIdNum = filter_var($serviceid, FILTER_VALIDATE_INT);
        if ($serviceIdNum === false) {
            return response()->json(['status' => 'error', 'message' => 'Service ID must be a valid number'], 400);
        }

        $userIdNum = null;
        if ($userId !== null && $userId !== '') {
            $userIdNum = filter_var($userId, FILTER_VALIDATE_INT);
            if ($userIdNum === false) {
                return response()->json(['status' => 'error', 'message' => 'User ID must be a valid number'], 400);
            }

            $user = User::find($userIdNum);
            if (!$user) {
                return response()->json(['status' => 'error', 'message' => 'User not found'], 404);
            }

            DailyCredits::ensureReset($user);
            $user->refresh();

            if ($user->queue_credits <= 0) {
                return response()->json(['status' => 'error', 'message' => 'No queue credits remaining today'], 403);
            }

            if ($user->is_suspended && $user->suspended_until && now()->lt($user->suspended_until)) {
                $untilIso = $user->suspended_until?->toISOString();
                $reason = (string) ($user->suspension_reason ?? '');
                $untilLabel = $user->suspended_until->setTimezone('Asia/Manila')->format('M d, Y h:i A');
                return response()->json([
                    'status' => 'error',
                    'message' => trim(($reason !== '' ? $reason . '. ' : '') . 'Suspended until ' . $untilLabel),
                    'isSuspended' => true,
                    'suspendedUntil' => $untilIso,
                    'suspensionReason' => $reason !== '' ? $reason : null,
                ], 403);
            }
        }

        $service = Service::query()->with('department')->find($serviceIdNum);
        if (!$service) {
            return response()->json(['status' => 'error', 'message' => 'Service not found'], 404);
        }

        [$startUtc, $endUtc] = ManilaTime::dayBoundsUtc();
        $nowUtc = now('UTC');

        $token = bin2hex(random_bytes(16));

        $maxTicketToday = Queue::query()
            ->where('service_id', $serviceIdNum)
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->max('ticket_number');

        $waitingResult = Queue::query()
            ->where('service_id', $serviceIdNum)
            ->where('called', false)
            ->where('missed', false)
            ->where('canceled_by_user', false)
            ->whereBetween('created_datetime', [$startUtc, $endUtc])
            ->count();

        $baseDefault = $service->default_number ?? 1000;

        $nextTicketNumber = $baseDefault;
        if ($maxTicketToday !== null && $maxTicketToday !== '') {
            $lastTicketNum = (int) $maxTicketToday;
            $nextTicketNumber = $lastTicketNum > 0 ? ($lastTicketNum + 1) : $baseDefault;
        }

        $ticketNumberStr = (string) $nextTicketNumber;

        $result = DB::transaction(function () use ($serviceIdNum, $token, $ticketNumberStr, $baseDefault, $nowUtc, $userIdNum, $service, $waitingResult) {
            $customer = Customer::query()->create([
                'phone_number' => 'WALK-IN',
            ]);

            $queueEntry = Queue::query()->create([
                'service_id' => $serviceIdNum,
                'transferred_service_id' => $serviceIdNum,
                'customer_id' => $customer->id,
                'ticket_number' => $ticketNumberStr,
                'called' => false,
                'preferred_prefix' => $service->prefix,
                'transferred_ticket' => false,
                'default_number' => $baseDefault,
                'missed' => false,
                'token' => $token,
                'created_datetime' => $nowUtc,
                'created_from' => $userIdNum ? 'mobile' : 'station',
                'user_id' => $userIdNum,
            ]);

            QrScan::query()->create([
                'token' => $token,
                'scanned' => false,
            ]);

            $studentTicket = null;
            if ($userIdNum) {
                $displayTicketNumber = (string) ($service->prefix ?? '').$ticketNumberStr;
                $studentTicket = StudentTicket::query()->create([
                    'user_id' => $userIdNum,
                    'queue_id' => $queueEntry->id,
                    'ticket_number' => $displayTicketNumber,
                    'service_name' => $service->name,
                    'department_name' => $service->department?->name ?? 'Unknown',
                    'status' => 'waiting',
                    'position' => $waitingResult + 1,
                    'created_at' => $nowUtc,
                ]);

                User::query()->whereKey($userIdNum)->update([
                    'total_queues_created' => DB::raw('total_queues_created + 1'),
                    'queue_credits' => DB::raw('queue_credits - 1'),
                ]);
            }

            return [$queueEntry, $studentTicket];
        });

        /** @var Queue $queueEntry */
        [$queueEntry, $studentTicket] = $result;

        $response = [
            'status' => 'success',
            'ticketNumber' => $ticketNumberStr,
            'waiting' => $waitingResult,
            'token' => $token,
            'queueId' => $queueEntry->id,
            'serviceName' => $service->name,
            'departmentName' => $service->department?->name ?? 'Unknown',
            'preferredPrefix' => (string) ($service->prefix ?? ''),
            'ticketDisplay' => (string) ($service->prefix ?? '').$ticketNumberStr,
        ];

        if ($studentTicket) {
            $response['studentTicketId'] = $studentTicket->id;
        }

        return response()->json($response, 200);
    }
}
