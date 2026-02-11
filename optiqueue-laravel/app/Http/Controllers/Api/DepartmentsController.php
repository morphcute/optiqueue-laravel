<?php

namespace App\Http\Controllers\Api;

use App\Models\Department;
use App\Support\UserActionLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class DepartmentsController
{
    public function index(): JsonResponse
    {
        $rows = Department::query()->orderBy('name')->get();
        $departments = $rows
            ->map(function (Department $d) {
                return [
                    'id' => $d->id,
                    'name' => $d->name,
                    'status' => $d->status,
                    'created' => $d->datecreated?->format('n/j/Y'),
                    'createdAt' => $d->datecreated,
                ];
            })
            ->values();

        $lastUpdated = $rows
            ->filter(fn (Department $d) => $d->datecreated !== null)
            ->sortByDesc('datecreated')
            ->first()
            ?->datecreated?->format('n/j/Y, g:i A');

        return response()->json([
            'status' => 'success',
            'departments' => $departments,
            'total' => $departments->count(),
            'lastUpdated' => $lastUpdated,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $name = trim((string) $request->input('name', ''));

        if ($name === '') {
            return response()->json(['error' => 'Department name is required'], 400);
        }

        $exists = Department::query()->where('name', $name)->exists();
        if ($exists) {
            return response()->json(['error' => 'Department name has already been taken'], 409);
        }

        $dept = Department::query()->create([
            'name' => $name,
            'status' => 'Active',
            'datecreated' => now(),
        ]);

        UserActionLogger::log('CREATE_DEPARTMENT', ['id' => $dept->id, 'name' => $dept->name], Auth::id(), $request);

        return response()->json(['success' => true], 200);
    }

    public function show(string $id): JsonResponse
    {
        $dept = Department::query()->find($id);
        if (!$dept) {
            return response()->json(['error' => 'Department not found'], 404);
        }

        return response()->json($dept, 200);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $dept = Department::query()->find($id);
        if (!$dept) {
            return response()->json(['error' => 'Department not found'], 404);
        }

        $data = $request->only(['name', 'status']);
        $dept->fill($data);
        $dept->save();

        UserActionLogger::log('UPDATE_DEPARTMENT', ['id' => $dept->id, 'name' => $dept->name, 'status' => $dept->status], Auth::id(), $request);

        return response()->json(['success' => true], 200);
    }

    public function destroy(string $id): JsonResponse
    {
        $dept = Department::query()->find($id);
        if (!$dept) {
            return response()->json(['error' => 'Department not found'], 404);
        }

        $snapshot = ['id' => $dept->id, 'name' => $dept->name];
        $dept->delete();

        UserActionLogger::log('DELETE_DEPARTMENT', $snapshot, Auth::id(), request());

        return response()->json(['success' => true], 200);
    }
}
