<?php

namespace App\Http\Controllers\Api;

use App\Models\Department;
use App\Models\Service;
use App\Support\UserActionLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ServicesController
{
    public function index(Request $request): JsonResponse
    {
        try {
            $departmentId = $request->query('departmentId');
            $activeOnly = filter_var($request->query('activeOnly'), FILTER_VALIDATE_BOOLEAN);

            if ($activeOnly) {
                $query = Service::query()
                    ->select(['id', 'name', 'prefix', 'status'])
                    ->where('status', 'Active')
                    ->orderBy('name');

                if ($departmentId !== null && $departmentId !== '') {
                    $query->where('department_id', (int) $departmentId);
                }

                $rows = $query->get();

                return response()->json(
                    $rows->map(fn (Service $s) => [
                        'ServiceID' => $s->id,
                        'Name' => $s->name,
                        'Prefix' => $s->prefix,
                        'status' => $s->status,
                    ])->values(),
                    200
                );
            }

            $query = Service::query()->with('department')->orderBy('name');

            if ($departmentId !== null && $departmentId !== '') {
                $query->where('department_id', (int) $departmentId)->where('status', 'Active');
            }

            $services = $query->get();

            $tableServices = $services->map(fn (Service $s) => [
                'ServiceID' => $s->id,
                'Name' => $s->name,
                'departmentId' => $s->department_id,
                'departmentName' => $s->department?->name ?? 'N/A',
                'Prefix' => $s->prefix,
                'status' => $s->status,
                'created' => $s->datecreated?->format('n/j/Y'),
                'createdAt' => $s->datecreated,
                'DefaultNumber' => $s->default_number ?? 0,
                'Instructions' => $s->instructions ?? '',
            ])->values();

            $lastUpdated = $services
                ->filter(fn (Service $s) => $s->datecreated !== null)
                ->sortByDesc('datecreated')
                ->first()
                ?->datecreated?->format('n/j/Y, g:i A');

            return response()->json([
                'status' => 'success',
                'services' => $tableServices,
                'total' => $tableServices->count(),
                'lastUpdated' => $lastUpdated,
            ]);
        } catch (\Throwable) {
            return response()->json([
                'status' => 'error',
                'services' => [],
                'total' => 0,
                'lastUpdated' => null,
            ], 200);
        }
    }

    public function store(Request $request): JsonResponse
    {
        try {
            $departmentId = (int) $request->input('departmentId');
            $serviceName = trim((string) $request->input('serviceName', ''));
            $prefix = trim((string) $request->input('prefix', 'A'));
            $instructions = $request->input('instructions');
            $defaultNumber = (int) ($request->input('defaultNumber') ?? 1000);

            if (!$departmentId || $serviceName === '') {
                return response()->json(['error' => 'Department ID and service name are required'], 400);
            }

            $exists = Service::query()
                ->where('department_id', $departmentId)
                ->whereRaw('LOWER(name) = ?', [mb_strtolower($serviceName)])
                ->exists();

            if ($exists) {
                return response()->json(['error' => 'Service name already exists in this department'], 409);
            }

            $deptExists = Department::query()->whereKey($departmentId)->exists();
            if (!$deptExists) {
                return response()->json(['error' => 'Department does not exist'], 400);
            }

            $service = Service::query()->create([
                'department_id' => $departmentId,
                'name' => $serviceName,
                'default_number' => $defaultNumber ?: 1000,
                'prefix' => $prefix !== '' ? $prefix : 'A',
                'instructions' => $instructions ?: null,
                'status' => 'Active',
                'datecreated' => now(),
            ]);

            UserActionLogger::log('CREATE_SERVICE', [
                'id' => $service->id,
                'departmentId' => $departmentId,
                'name' => $serviceName,
                'prefix' => $prefix,
                'defaultNumber' => $defaultNumber ?: 1000,
            ], Auth::id(), $request);

            return response()->json(['success' => true], 201);
        } catch (\Throwable) {
            return response()->json(['error' => 'Failed to create service'], 500);
        }
    }

    public function show(string $id): JsonResponse
    {
        $service = Service::query()->with('department')->find($id);
        if (!$service) {
            return response()->json(['status' => 'error', 'message' => 'Service not found'], 404);
        }

        return response()->json(['status' => 'success', 'service' => $service]);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $service = Service::query()->find($id);
        if (!$service) {
            return response()->json(['status' => 'error', 'message' => 'Service not found'], 404);
        }

        $service->fill($request->only([
            'department_id',
            'name',
            'default_number',
            'prefix',
            'status',
            'instructions',
        ]));
        $service->save();

        UserActionLogger::log('UPDATE_SERVICE', [
            'id' => $service->id,
            'departmentId' => $service->department_id,
            'name' => $service->name,
            'prefix' => $service->prefix,
            'defaultNumber' => $service->default_number,
            'status' => $service->status,
        ], Auth::id(), $request);

        return response()->json(['status' => 'success', 'service' => $service]);
    }

    public function destroy(string $id): JsonResponse
    {
        $service = Service::query()->find($id);
        if (!$service) {
            return response()->json(['status' => 'error', 'message' => 'Service not found'], 404);
        }

        $snapshot = [
            'id' => $service->id,
            'departmentId' => $service->department_id,
            'name' => $service->name,
        ];
        $service->delete();

        UserActionLogger::log('DELETE_SERVICE', $snapshot, Auth::id(), request());

        return response()->json(['status' => 'success']);
    }
}
