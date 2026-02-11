<?php

namespace App\Support;

use App\Models\UserLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class UserActionLogger
{
    public static function log(string $action, mixed $details = null, ?int $userId = null, ?Request $request = null): void
    {
        $userId = $userId ?? Auth::id();
        if (!$userId) {
            return;
        }

        $payload = null;
        if (is_array($details) || is_object($details)) {
            $payload = json_encode($details, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        } elseif (is_string($details) && trim($details) !== '') {
            $payload = $details;
        }

        UserLog::query()->create([
            'user_id' => $userId,
            'action' => $action,
            'details' => $payload,
            'ip_address' => self::clientIp($request),
            'created_at' => now('UTC'),
        ]);
    }

    public static function clientIp(?Request $request = null): ?string
    {
        $request = $request ?? request();

        $xff = $request->header('x-forwarded-for');
        if (is_string($xff) && trim($xff) !== '') {
            $first = trim(explode(',', $xff)[0] ?? '');
            if ($first !== '') {
                return $first;
            }
        }

        $xri = $request->header('x-real-ip');
        if (is_string($xri) && trim($xri) !== '') {
            return trim($xri);
        }

        $ip = $request->ip();

        return is_string($ip) && trim($ip) !== '' ? $ip : null;
    }
}

