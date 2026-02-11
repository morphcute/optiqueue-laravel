<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Response;

class TouchLastSeenAt
{
    public function handle(Request $request, Closure $next): Response
    {
        static $checked = false;
        static $hasColumn = false;

        if (! $checked) {
            $checked = true;
            try {
                $hasColumn = Schema::hasColumn('users', 'last_seen_at');
            } catch (\Throwable $e) {
                $hasColumn = false;
            }
        }

        $user = $request->user();
        if ($user && $hasColumn) {
            $now = now();
            $last = $user->last_seen_at;
            $shouldTouch = ! $last || $now->diffInSeconds($last) >= 60;
            if ($shouldTouch) {
                try {
                    $user->last_seen_at = $now;
                    $user->save();
                } catch (QueryException $e) {
                    $hasColumn = false;
                }
            }
        }

        return $next($request);
    }
}
