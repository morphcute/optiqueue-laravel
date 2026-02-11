<?php

namespace App\Http\Controllers\Api;

use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Schema;

class PresenceController
{
    public function heartbeat(): JsonResponse
    {
        $user = Auth::user();
        if (! $user || ! ($user instanceof User)) {
            return response()->json(['status' => 'error', 'message' => 'Unauthorized'], 401);
        }

        try {
            if (Schema::hasColumn('users', 'last_seen_at')) {
                $now = now();
                $last = $user->last_seen_at;
                $shouldTouch = ! $last || $now->diffInSeconds($last) >= 30;
                if ($shouldTouch) {
                    $user->last_seen_at = $now;
                    $user->save();
                }
            }
        } catch (QueryException) {
        }

        return response()->json([
            'status' => 'success',
            'lastSeenAt' => $user->last_seen_at,
        ]);
    }
}
