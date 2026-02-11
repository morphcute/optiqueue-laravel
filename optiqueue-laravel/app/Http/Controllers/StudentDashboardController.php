<?php

namespace App\Http\Controllers;

use App\Models\Queue;
use App\Models\Service;
use App\Models\StudentTicket;
use App\Support\DailyCredits;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class StudentDashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        if ($user) {
            DailyCredits::ensureReset($user);
            $user->refresh();
        }

        // 1. Get Student Tickets
        $recentTickets = StudentTicket::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->take(10)
            ->with(['queue' => function ($q) {
                $q->select(['id', 'preferred_prefix', 'created_datetime']);
            }])
            ->get()
            ->map(function ($ticket) {
                $prefix = (string) ($ticket->queue?->preferred_prefix ?? '');
                $rawNumber = (string) ($ticket->ticket_number ?? '');
                $ticketNumber = $rawNumber;
                if ($prefix !== '' && $rawNumber !== '' && preg_match('/^\d+$/', $rawNumber)) {
                    $ticketNumber = $prefix.$rawNumber;
                }

                return [
                    'id' => $ticket->id,
                    'ticket_number' => $ticketNumber,
                    'service_name' => $ticket->service_name,
                    'department_name' => $ticket->department_name,
                    'status' => $ticket->status,
                    'created_at' => $ticket->created_at?->toISOString(),
                    'position' => $ticket->position,
                ];
            });

        // 2. Queue Insights
        $weeklyTickets = StudentTicket::where('user_id', $user->id)
            ->where('created_at', '>=', now()->startOfWeek())
            ->count();

        $favoriteLocation = StudentTicket::where('user_id', $user->id)
            ->select('department_name', DB::raw('count(*) as total'))
            ->groupBy('department_name')
            ->orderByDesc('total')
            ->first();

        $insights = [
            'weeklyTickets' => $weeklyTickets,
            'favoriteLocation' => $favoriteLocation ? $favoriteLocation->department_name : 'N/A',
        ];

        // 3. Stats
        $stats = [
            'total' => StudentTicket::where('user_id', $user->id)->count(),
            'completed' => StudentTicket::where('user_id', $user->id)->where('status', 'Completed')->count(),
            'no_show' => StudentTicket::where('user_id', $user->id)->where('status', 'No-Show')->count(),
            'canceled' => StudentTicket::where('user_id', $user->id)->where('status', 'Canceled')->count(),
        ];

        // 4. Departments for Virtual Queue
        // Get departments with count of active services
        $departments = Service::with('department')
            ->where('status', 'Active')
            ->get()
            ->groupBy('department_id')
            ->map(function ($services) {
                $dept = $services->first()->department;
                return [
                    'id' => $dept->id,
                    'name' => $dept->name,
                    'count' => $services->count(),
                    'icon' => strtoupper(substr($dept->name, 0, 1)),
                    'color' => $this->getDeptColor($dept->id),
                ];
            })
            ->values();

        $isSuspended = $user->is_suspended && $user->suspended_until && now()->lt($user->suspended_until);

        return Inertia::render('Student/Dashboard', [
            'tickets' => $recentTickets,
            'insights' => $insights,
            'stats' => $stats,
            'departments' => $departments,
            'credits' => $user->queue_credits,
            'isSuspended' => $isSuspended,
            'suspendedUntil' => $user->suspended_until?->toISOString(),
            'suspensionReason' => $user->suspension_reason,
        ]);
    }

    private function getDeptColor($id)
    {
        $colors = ['bg-purple-500', 'bg-blue-500', 'bg-indigo-500', 'bg-pink-500', 'bg-orange-500', 'bg-teal-500'];
        return $colors[$id % count($colors)];
    }
}
