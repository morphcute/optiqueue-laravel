<?php

namespace App\Http\Controllers\Api;

use App\Models\StudentTicket;
use App\Services\TicketStatusService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class StudentRecentTicketsController
{
    public function __invoke(Request $request, TicketStatusService $statusService): JsonResponse
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 401);
        }

        $tickets = StudentTicket::query()
            ->where('user_id', (int) $user->id)
            ->with(['queue' => function ($q) {
                $q->select(['id', 'preferred_prefix', 'created_datetime']);
            }])
            ->orderByDesc('created_at')
            ->limit(12)
            ->get();

        $payload = $tickets->map(function (StudentTicket $t) use ($statusService) {
            $statusResult = $statusService->updateStudentTicketStatus((int) $t->id);
            $status = $statusResult['status'] ?? $t->status ?? 'waiting';
            $waiting = (int) ($statusResult['waiting'] ?? 0);
            $position = $status === 'waiting' ? ($waiting + 1) : ($t->position ?? 0);

            $prefix = (string) ($t->queue?->preferred_prefix ?? '');
            $rawNumber = (string) ($t->ticket_number ?? '');
            $ticketNumber = $rawNumber;
            if ($prefix !== '' && $rawNumber !== '' && preg_match('/^\d+$/', $rawNumber)) {
                $ticketNumber = $prefix.$rawNumber;
            }

            return [
                'id' => (int) $t->id,
                'ticketNumber' => $ticketNumber,
                'serviceName' => (string) ($t->service_name ?? ''),
                'departmentName' => (string) ($t->department_name ?? ''),
                'createdAt' => $t->created_at?->toISOString(),
                'position' => (int) $position,
                'waiting' => (int) $waiting,
                'status' => (string) $status,
            ];
        })->values();

        return response()->json($payload, 200);
    }
}

