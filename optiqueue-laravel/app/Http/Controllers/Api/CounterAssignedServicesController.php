<?php

namespace App\Http\Controllers\Api;

use App\Models\Counter;
use App\Support\CounterData;
use Illuminate\Http\JsonResponse;

class CounterAssignedServicesController
{
    public function __invoke(string $id): JsonResponse
    {
        $counterId = filter_var($id, FILTER_VALIDATE_INT);
        if ($counterId === false || $counterId <= 0) {
            return response()->json(['status' => 'error', 'message' => 'Invalid counter id'], 400);
        }

        $counter = Counter::query()->find($counterId);
        if (!$counter) {
            return response()->json(['status' => 'error', 'message' => 'Counter not found'], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => CounterData::assignedServices($counter),
        ]);
    }
}

