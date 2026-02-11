<?php

namespace App\Http\Controllers\Api;

use App\Models\Counter;
use App\Support\CounterData;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CounterQueueStatsController
{
    public function __invoke(Request $request, string $id): JsonResponse
    {
        $counterId = filter_var($id, FILTER_VALIDATE_INT);
        if ($counterId === false || $counterId <= 0) {
            return response()->json(['status' => 'error', 'message' => 'Invalid counter id'], 400);
        }

        $counter = Counter::query()->find($counterId);
        if (!$counter) {
            return response()->json(['status' => 'error', 'message' => 'Counter not found'], 404);
        }

        $serviceIdRaw = $request->query('serviceId');
        $serviceId = $serviceIdRaw !== null && $serviceIdRaw !== '' ? (int) $serviceIdRaw : null;

        $stats = CounterData::queueStats($counter, $serviceId);

        return response()->json(array_merge(['status' => 'success'], $stats));
    }
}

