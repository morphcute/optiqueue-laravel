<?php

namespace App\Http\Controllers\Api;

use App\Models\StudentList;
use App\Support\UserActionLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class StudentListController
{
    public function index(): JsonResponse
    {
        $students = StudentList::query()
            ->orderBy('full_name')
            ->get()
            ->map(function (StudentList $row) {
                return [
                    'id' => $row->id,
                    'fullName' => $row->full_name,
                    'birthday' => $row->birthday?->format('m/d/Y'),
                    'aid' => $row->aid,
                    'status' => $row->status,
                    'createdAt' => $row->created_at,
                ];
            })
            ->values();

        return response()->json(['status' => 'success', 'students' => $students]);
    }

    public function import(Request $request): JsonResponse
    {
        $rows = $request->input('rows', []);
        if (!is_array($rows) || count($rows) === 0) {
            return response()->json(['status' => 'error', 'message' => 'rows is required'], 400);
        }

        $created = 0;
        $updated = 0;
        DB::transaction(function () use ($rows, &$created, &$updated) {
            foreach ($rows as $row) {
                if (!is_array($row)) {
                    continue;
                }
                $fullName = trim((string) ($row['full_name'] ?? $row['fullName'] ?? ''));
                $aid = trim((string) ($row['aid'] ?? ''));
                $birthday = $row['birthday'] ?? null;
                if ($fullName === '' || $aid === '' || !$birthday) {
                    continue;
                }

                $status = (string) ($row['status'] ?? 'active');

                $existing = StudentList::query()->where('aid', $aid)->first();
                if ($existing) {
                    $existing->update([
                        'full_name' => $fullName,
                        'birthday' => $birthday,
                        'status' => $status,
                    ]);
                    $updated += 1;
                } else {
                    StudentList::query()->create([
                        'full_name' => $fullName,
                        'birthday' => $birthday,
                        'aid' => $aid,
                        'status' => $status,
                    ]);
                    $created += 1;
                }
            }
        });

        UserActionLogger::log('IMPORT_STUDENT_LIST', ['created' => $created, 'updated' => $updated], Auth::id(), $request);

        return response()->json(['status' => 'success', 'created' => $created, 'updated' => $updated]);
    }

    public function clear(): JsonResponse
    {
        $count = StudentList::query()->count();
        StudentList::query()->delete();
        UserActionLogger::log('CLEAR_STUDENT_LIST', ['deleted' => $count], Auth::id(), request());
        return response()->json(['status' => 'success']);
    }
}
