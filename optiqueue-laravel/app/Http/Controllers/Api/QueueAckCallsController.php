<?php

namespace App\Http\Controllers\Api;

use App\Models\Call;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QueueAckCallsController
{
    public function __invoke(Request $request): JsonResponse
    {
        $callIds = $request->input('callIds', []);
        if (!is_array($callIds)) {
            $callIds = [];
        }

        $ids = array_values(array_filter(array_map('intval', $callIds), fn (int $v) => $v > 0));

        if (count($ids) === 0) {
            return response()->json(['status' => 'success', 'updated' => 0], 200, [
                'Cache-Control' => 'no-store, max-age=0',
            ]);
        }

        try {
            $updated = Call::query()
                ->whereIn('id', $ids)
                ->whereNull('announced_datetime')
                ->update(['announced_datetime' => now('UTC')]);

            return response()->json(['status' => 'success', 'updated' => $updated], 200, [
                'Cache-Control' => 'no-store, max-age=0',
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to acknowledge calls',
                'details' => $e->getMessage(),
            ], 500, [
                'Cache-Control' => 'no-store, max-age=0',
            ]);
        }
    }
}

