<?php

namespace App\Http\Controllers\Api;

use App\Models\UserLog;
use Illuminate\Http\JsonResponse;

class AdminLogsController
{
    public function index(): JsonResponse
    {
        $logs = UserLog::query()
            ->with('user:id,name,email,role')
            ->orderByDesc('created_at')
            ->limit(100)
            ->get();

        return response()->json([
            'status' => 'success',
            'logs' => $logs->map(fn (UserLog $log) => [
                'id' => $log->id,
                'action' => $log->action,
                'details' => $log->details,
                'ip_address' => $log->ip_address,
                'created_at' => $log->created_at?->toISOString(),
                'user' => $log->user ? [
                    'id' => $log->user->id,
                    'name' => $log->user->name,
                    'email' => $log->user->email,
                    'role' => $log->user->role ?? null,
                ] : null,
            ]),
        ]);
    }
}

