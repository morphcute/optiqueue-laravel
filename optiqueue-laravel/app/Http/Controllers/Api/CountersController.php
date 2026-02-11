<?php

namespace App\Http\Controllers\Api;

use App\Models\Counter;
use App\Models\Service;
use App\Models\User;
use App\Support\UserActionLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class CountersController
{
    public function index(): JsonResponse
    {
        $counters = Counter::query()->orderBy('name')->get();

        $counterIds = $counters->pluck('id')->all();

        $serviceIds = $counters
            ->flatMap(fn (Counter $c) => $c->assignedServiceIds())
            ->unique()
            ->values()
            ->all();

        $servicesById = Service::query()
            ->whereIn('id', $serviceIds)
            ->get(['id', 'name'])
            ->keyBy('id');

        $usersByCounterId = User::query()
            ->whereIn('assigned_counter_id', $counterIds)
            ->get(['id', 'name', 'assigned_counter_id'])
            ->groupBy('assigned_counter_id');

        $rows = $counters
            ->map(function (Counter $c) use ($servicesById, $usersByCounterId) {
                $main = $c->assigned_service_id ? $servicesById->get((int) $c->assigned_service_id) : null;
                $additionalIds = [
                    $c->assigned_service1_id,
                    $c->assigned_service2_id,
                    $c->assigned_service3_id,
                    $c->assigned_service4_id,
                ];
                $additional = collect($additionalIds)
                    ->map(fn ($id) => $id ? $servicesById->get((int) $id) : null)
                    ->filter()
                    ->values()
                    ->map(fn ($s) => ['id' => $s->id, 'name' => $s->name])
                    ->all();

                $assignedUser = $usersByCounterId->get($c->id)?->first();
                $assignedUserId = $assignedUser?->id ?? null;
                $assignedUserName = $assignedUser?->name ?? null;

                return [
                    'id' => $c->id,
                    'name' => $c->name,
                    'status' => $c->status,
                    'assigned_service_id' => $c->assigned_service_id,
                    'assigned_service1_id' => $c->assigned_service1_id,
                    'assigned_service2_id' => $c->assigned_service2_id,
                    'assigned_service3_id' => $c->assigned_service3_id,
                    'assigned_service4_id' => $c->assigned_service4_id,
                    'assignedUserId' => $assignedUserId,
                    'assignedUserName' => $assignedUserName,
                    'mainService' => $main ? ['id' => $main->id, 'name' => $main->name] : null,
                    'additionalServices' => $additional,
                ];
            })
            ->values();

        return response()->json([
            'status' => 'success',
            'counters' => $rows,
            'total' => $rows->count(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $name = trim((string) $request->input('name', ''));
        if ($name === '') {
            return response()->json(['status' => 'error', 'message' => 'name is required'], 400);
        }

        $counter = Counter::query()->create([
            'name' => $name,
            'assigned_service_id' => (int) ($request->input('assigned_service_id') ?? 0) ?: null,
            'assigned_service1_id' => (int) ($request->input('assigned_service1_id') ?? 0) ?: null,
            'assigned_service2_id' => (int) ($request->input('assigned_service2_id') ?? 0) ?: null,
            'assigned_service3_id' => (int) ($request->input('assigned_service3_id') ?? 0) ?: null,
            'assigned_service4_id' => (int) ($request->input('assigned_service4_id') ?? 0) ?: null,
            'status' => (string) ($request->input('status') ?? 'Active'),
            'is_on_break' => false,
        ]);

        UserActionLogger::log('CREATE_COUNTER', [
            'id' => $counter->id,
            'name' => $counter->name,
            'status' => $counter->status,
            'services' => $counter->assignedServiceIds(),
        ], Auth::id(), $request);

        return response()->json(['status' => 'success', 'counter' => $counter], 201);
    }

    public function show(string $id): JsonResponse
    {
        $counter = Counter::query()->find($id);
        if (!$counter) {
            return response()->json(['status' => 'error', 'message' => 'Counter not found'], 404);
        }

        return response()->json(['status' => 'success', 'counter' => $counter]);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $counter = Counter::query()->find($id);
        if (!$counter) {
            return response()->json(['status' => 'error', 'message' => 'Counter not found'], 404);
        }

        $counter->fill($request->only([
            'name',
            'status',
            'assigned_service_id',
            'assigned_service1_id',
            'assigned_service2_id',
            'assigned_service3_id',
            'assigned_service4_id',
        ]));
        $counter->save();

        UserActionLogger::log('UPDATE_COUNTER', [
            'id' => $counter->id,
            'name' => $counter->name,
            'status' => $counter->status,
            'services' => $counter->assignedServiceIds(),
        ], Auth::id(), $request);

        return response()->json(['status' => 'success', 'counter' => $counter]);
    }

    public function destroy(string $id): JsonResponse
    {
        $counter = Counter::query()->find($id);
        if (!$counter) {
            return response()->json(['status' => 'error', 'message' => 'Counter not found'], 404);
        }

        $snapshot = [
            'id' => $counter->id,
            'name' => $counter->name,
        ];
        $counter->delete();

        UserActionLogger::log('DELETE_COUNTER', $snapshot, Auth::id(), request());

        return response()->json(['status' => 'success']);
    }

    public function breakStart(Request $request, string $id): JsonResponse
    {
        $counter = Counter::query()->find($id);
        if (!$counter) {
            return response()->json(['status' => 'error', 'message' => 'Counter not found'], 404);
        }

        $durationMinutes = (int) ($request->input('durationMinutes') ?? $request->input('breakDuration') ?? 0);
        if ($durationMinutes <= 0) {
            $durationMinutes = 10;
        }
        $durationMinutes = max(1, min($durationMinutes, 180));

        $startUtc = now('UTC');
        $endUtc = $startUtc->copy()->addMinutes($durationMinutes);

        $counter->update([
            'is_on_break' => true,
            'break_start_time' => $startUtc,
            'break_end_time' => $endUtc,
            // Don't save break reason to database - use it only for display
            'break_reason' => null,
        ]);

        UserActionLogger::log('COUNTER_BREAK_START', [
            'id' => $counter->id,
            'name' => $counter->name,
            'durationMinutes' => $durationMinutes,
            'breakReason' => $counter->break_reason,
        ], Auth::id(), $request);

        return response()->json(['status' => 'success', 'counter' => $counter]);
    }

    public function breakEnd(string $id): JsonResponse
    {
        $counter = Counter::query()->find($id);
        if (!$counter) {
            return response()->json(['status' => 'error', 'message' => 'Counter not found'], 404);
        }

        $counter->update([
            'is_on_break' => false,
            'break_end_time' => now('UTC'),
        ]);

        UserActionLogger::log('COUNTER_BREAK_END', [
            'id' => $counter->id,
            'name' => $counter->name,
        ], Auth::id(), request());

        return response()->json(['status' => 'success', 'counter' => $counter]);
    }

    public function breakStatus(string $id): JsonResponse
    {
        $counter = Counter::query()->find($id);
        if (!$counter) {
            return response()->json(['status' => 'error', 'message' => 'Counter not found'], 404);
        }

        $isOnBreak = (bool) $counter->is_on_break;
        if ($isOnBreak && $counter->break_end_time && $counter->break_end_time->lte(now('UTC'))) {
            $counter->update([
                'is_on_break' => false,
            ]);
            $counter->refresh();
            $isOnBreak = false;
        }

        return response()->json([
            'status' => 'success',
            'isOnBreak' => $isOnBreak,
            'breakStartTime' => $counter->break_start_time?->toISOString(),
            'breakEndTime' => $counter->break_end_time?->toISOString(),
            'breakReason' => $counter->break_reason,
        ]);
    }

    public function breakStatusAll(): JsonResponse
    {
        $counters = Counter::query()->orderBy('name')->get(['id', 'name', 'is_on_break', 'break_start_time', 'break_end_time', 'break_reason']);

        return response()->json([
            'status' => 'success',
            'counters' => $counters,
        ]);
    }
}
