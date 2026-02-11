<?php

namespace App\Http\Controllers\Api;

use App\Models\Counter;
use App\Models\LoginSetting;
use App\Models\PendingUser;
use App\Models\User;
use App\Support\UserActionLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class UsersController
{
    public function index(): JsonResponse
    {
        $pending = PendingUser::query()
            ->where('status', 'pending')
            ->orderByDesc('created_at')
            ->get();

        $staff = User::query()
            ->whereIn('role', ['Administrator', 'Staff'])
            ->orderBy('name')
            ->get()
            ->map(function (User $user) {
                $counterName = null;
                if ($user->assigned_counter_id) {
                    $counterName = Counter::query()
                        ->whereKey($user->assigned_counter_id)
                        ->value('name');
                }

                return array_merge($user->toArray(), [
                    'assigned_counter_name' => $counterName,
                ]);
            })
            ->values();

        $students = User::query()
            ->where('role', 'Student')
            ->orderBy('name')
            ->get()
            ->map(function (User $user) {
                return $user->toArray();
            })
            ->values();

        return response()->json([
            'status' => 'success',
            'pending' => $pending,
            'staff' => $staff,
            'students' => $students,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $payload = $request->all();
        $validator = Validator::make($payload, [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string', 'min:6'],
            'username' => ['nullable', 'string', 'max:255'],
            'role' => ['required', 'in:Administrator,Staff'],
            'assigned_counter_id' => ['nullable', 'integer'],
        ]);

        if ($validator->fails()) {
            return response()->json(['status' => 'error', 'message' => $validator->errors()->first()], 422);
        }

        $name = trim((string) $payload['name']);
        $email = trim((string) $payload['email']);
        $role = (string) $payload['role'];
        $password = (string) $payload['password'];
        $assignedCounterId = $payload['assigned_counter_id'] ?? null;
        $assignedCounterId = $assignedCounterId ? (int) $assignedCounterId : null;

        $username = trim((string) ($payload['username'] ?? ''));
        if ($username === '') {
            $base = Str::before($email, '@');
            $username = $base;
            $suffix = 1;
            while (User::query()->whereRaw('LOWER(username) = ?', [strtolower($username)])->exists()) {
                $username = $base.$suffix;
                $suffix += 1;
            }
        }

        if (User::query()->whereRaw('LOWER(email) = ?', [strtolower($email)])->exists()) {
            return response()->json(['status' => 'error', 'message' => 'Email already exists'], 409);
        }

        if (User::query()->whereRaw('LOWER(username) = ?', [strtolower($username)])->exists()) {
            return response()->json(['status' => 'error', 'message' => 'Username already exists'], 409);
        }

        if ($role === 'Staff' && !$assignedCounterId) {
            return response()->json(['status' => 'error', 'message' => 'Staff must be assigned to a counter'], 422);
        }

        if ($assignedCounterId) {
            if (! Counter::query()->whereKey($assignedCounterId)->exists()) {
                return response()->json(['status' => 'error', 'message' => 'Counter not found'], 404);
            }

            $alreadyAssigned = User::query()
                ->where('assigned_counter_id', $assignedCounterId)
                ->where('status', 'Active')
                ->exists();
            if ($alreadyAssigned) {
                return response()->json(['status' => 'error', 'message' => 'This counter is already assigned'], 409);
            }
        }

        $user = User::query()->create([
            'name' => $name,
            'username' => $username,
            'email' => $email,
            'password' => Hash::make($password),
            'role' => $role,
            'assigned_counter_id' => $assignedCounterId,
            'status' => 'Active',
            'logged_in' => false,
            'queue_credits' => 5,
        ]);

        UserActionLogger::log('CREATE_USER', [
            'id' => $user->id,
            'email' => $user->email,
            'role' => $user->role,
            'assignedCounterId' => $user->assigned_counter_id,
        ], Auth::id(), $request);

        return response()->json(['status' => 'success', 'user' => $user], 201);
    }

    public function show(string $id): JsonResponse
    {
        $user = User::query()->find($id);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found'], 404);
        }

        return response()->json(['status' => 'success', 'user' => $user]);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $user = User::query()->find($id);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found'], 404);
        }

        $payload = $request->all();
        $name = trim((string) ($payload['name'] ?? $user->name));
        $username = trim((string) ($payload['username'] ?? $user->username));
        $email = trim((string) ($payload['email'] ?? $user->email));
        $role = (string) ($payload['role'] ?? $user->role);
        $status = (string) ($payload['status'] ?? $user->status);

        $assignedCounterId = $payload['assigned_counter_id'] ?? $payload['assignedCounterId'] ?? $user->assigned_counter_id;
        $assignedCounterId = $assignedCounterId ? (int) $assignedCounterId : null;

        $isSuspended = $payload['is_suspended'] ?? $payload['isSuspended'] ?? $user->is_suspended;
        $isSuspended = filter_var($isSuspended, FILTER_VALIDATE_BOOL, FILTER_NULL_ON_FAILURE);
        $isSuspended = $isSuspended ?? (bool) $user->is_suspended;

        $suspendedUntil = $payload['suspended_until'] ?? $payload['suspendedUntil'] ?? $user->suspended_until;
        $suspensionReason = $payload['suspension_reason'] ?? $payload['suspensionReason'] ?? $user->suspension_reason;

        if ($name === '' || $username === '' || $email === '' || $role === '') {
            return response()->json(['status' => 'error', 'message' => 'Name, username, email, and role are required'], 400);
        }

        $existing = User::query()
            ->where('id', '!=', $user->id)
            ->where(function ($q) use ($email, $username) {
                $q->whereRaw('LOWER(email) = ?', [strtolower($email)])
                    ->orWhereRaw('LOWER(username) = ?', [strtolower($username)]);
            })
            ->exists();
        if ($existing) {
            return response()->json(['status' => 'error', 'message' => 'Email or Username already exists'], 409);
        }

        if ($role === 'Staff' && !$assignedCounterId) {
            return response()->json(['status' => 'error', 'message' => 'Staff must be assigned to a counter'], 422);
        }

        if ($assignedCounterId) {
            if (! Counter::query()->whereKey($assignedCounterId)->exists()) {
                return response()->json(['status' => 'error', 'message' => 'Counter not found'], 404);
            }

            $counterCheck = User::query()
                ->where('id', '!=', $user->id)
                ->where('assigned_counter_id', $assignedCounterId)
                ->where('status', 'Active')
                ->exists();
            if ($counterCheck) {
                return response()->json(['status' => 'error', 'message' => 'This counter is already assigned'], 409);
            }
        }

        $oldPassword = (string) ($payload['oldPassword'] ?? $payload['old_password'] ?? '');
        $newPassword = (string) ($payload['newPassword'] ?? $payload['new_password'] ?? '');
        $forcePasswordChange = (bool) ($payload['forcePasswordChange'] ?? $payload['force_password_change'] ?? false);

        if (!$forcePasswordChange && $newPassword !== '' && trim($oldPassword) === '') {
            return response()->json(['status' => 'error', 'message' => 'Old password is required to change password'], 400);
        }

        if (!$forcePasswordChange && trim($oldPassword) !== '') {
            if (! Hash::check($oldPassword, (string) $user->password)) {
                return response()->json(['status' => 'error', 'message' => 'Old password is incorrect'], 401);
            }
        }

        $user->fill([
            'name' => $name,
            'username' => $username,
            'email' => $email,
            'role' => $role,
            'assigned_counter_id' => $assignedCounterId,
            'status' => $status,
            'is_suspended' => $isSuspended,
            'suspended_until' => $suspendedUntil ?: null,
            'suspension_reason' => $suspensionReason ?: null,
        ]);

        if (trim($newPassword) !== '') {
            $user->password = Hash::make($newPassword);
        }

        $user->save();

        UserActionLogger::log('UPDATE_USER', [
            'id' => $user->id,
            'email' => $user->email,
            'role' => $user->role,
            'status' => $user->status,
            'assignedCounterId' => $user->assigned_counter_id,
            'isSuspended' => (bool) $user->is_suspended,
        ], Auth::id(), $request);

        return response()->json(['status' => 'success', 'user' => $user]);
    }

    public function destroy(string $id): JsonResponse
    {
        $user = User::query()->find($id);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found'], 404);
        }

        $adminPassword = request()->input('adminPassword') ?? request()->input('admin_password');
        $adminPassword = is_string($adminPassword) ? $adminPassword : '';
        if (trim($adminPassword) === '') {
            return response()->json(['status' => 'error', 'message' => 'Administrator password required'], 400);
        }

        $admins = User::query()
            ->where('role', 'Administrator')
            ->pluck('password')
            ->all();
        if (count($admins) === 0) {
            return response()->json(['status' => 'error', 'message' => 'No Administrator account found'], 500);
        }

        $validAdmin = false;
        foreach ($admins as $hash) {
            if (Hash::check($adminPassword, (string) $hash)) {
                $validAdmin = true;
                break;
            }
        }
        if (!$validAdmin) {
            return response()->json(['status' => 'error', 'message' => 'Invalid Administrator password'], 403);
        }

        if ($user->role === 'Administrator') {
            return response()->json(['status' => 'error', 'message' => 'Cannot delete Administrator account'], 403);
        }

        $user->assigned_counter_id = null;
        $user->save();
        $snapshot = ['id' => $user->id, 'email' => $user->email, 'role' => $user->role];
        $user->delete();

        UserActionLogger::log('DELETE_USER', $snapshot, Auth::id(), request());

        return response()->json(['status' => 'success']);
    }

    public function liftBan(Request $request): JsonResponse
    {
        $id = $request->input('id');
        $idNum = filter_var($id, FILTER_VALIDATE_INT);
        if ($idNum === false) {
            return response()->json(['status' => 'error', 'message' => 'id is required'], 400);
        }

        $user = User::query()->find($idNum);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found'], 404);
        }

        $user->update([
            'is_suspended' => false,
            'suspended_until' => null,
            'suspension_reason' => null,
            'total_no_shows' => 0,
        ]);

        UserActionLogger::log('LIFT_BAN', ['id' => $user->id, 'email' => $user->email], Auth::id(), $request);

        return response()->json(['status' => 'success']);
    }

    public function approve(Request $request): JsonResponse
    {
        $id = $request->input('id');
        $idNum = filter_var($id, FILTER_VALIDATE_INT);
        if ($idNum === false) {
            return response()->json(['status' => 'error', 'message' => 'id is required'], 400);
        }

        $pending = PendingUser::query()->find($idNum);
        if (!$pending || $pending->status !== 'pending') {
            return response()->json(['status' => 'error', 'message' => 'Pending user not found'], 404);
        }

        if (User::query()->where('email', $pending->email)->exists()) {
            return response()->json(['status' => 'error', 'message' => 'email already exists'], 409);
        }

        $user = User::query()->create([
            'name' => $pending->name,
            'username' => $pending->username,
            'email' => $pending->email,
            'password' => $pending->password,
            'role' => 'Student',
            'status' => 'Active',
            'student_id' => $pending->aid ?: null,
            'birthday' => $pending->birthday,
            'queue_credits' => 5,
        ]);

        $pending->update([
            'status' => 'approved',
            'reviewed_at' => now('UTC'),
            'reviewed_by' => Auth::id(),
        ]);

        try {
            $row = LoginSetting::query()->find(1);
            $settings = is_array($row?->settings) ? $row->settings : [];

            $enabled = $settings['enableApprovalEmail'] ?? true;
            $enabled = filter_var($enabled, FILTER_VALIDATE_BOOL, FILTER_NULL_ON_FAILURE);
            $enabled = $enabled === null ? true : (bool) $enabled;

            if ($enabled) {
                $appName = trim((string) ($settings['appName'] ?? 'OptiQueue'));
                $fromAddress = trim((string) ($settings['emailFromAddress'] ?? ''));
                $fromName = trim((string) ($settings['emailFromName'] ?? ''));
                $adminEmail = trim((string) ($settings['adminEmail'] ?? ''));
                $subject = trim((string) ($settings['approvalEmailSubject'] ?? 'Your OptiQueue account has been approved'));
                $html = (string) ($settings['approvalEmailHtml'] ?? '');
                if (trim($html) === '') {
                    $html = '<p>Hello {{name}},</p><p>Your OptiQueue account has been approved.</p>';
                }

                $loginUrl = url('/login');
                $replacements = [
                    '{{appName}}' => e($appName),
                    '{{name}}' => e($user->name),
                    '{{username}}' => e($user->username),
                    '{{email}}' => e($user->email),
                    '{{loginUrl}}' => e($loginUrl),
                ];
                $htmlResolved = str_replace(array_keys($replacements), array_values($replacements), $html);

                Mail::send([], [], function ($message) use ($user, $fromAddress, $fromName, $adminEmail, $subject, $htmlResolved) {
                    $message->to($user->email, $user->name)->subject($subject);
                    if ($fromAddress !== '') {
                        $message->from($fromAddress, $fromName !== '' ? $fromName : null);
                    }
                    if ($adminEmail !== '') {
                        $message->bcc($adminEmail);
                    }
                    $message->html($htmlResolved);
                });
            }
        } catch (\Throwable $e) {
        }

        UserActionLogger::log('APPROVE_USER', [
            'pendingId' => $pending->id,
            'userId' => $user->id,
            'email' => $user->email,
        ], Auth::id(), $request);

        return response()->json(['status' => 'success', 'user' => $user]);
    }

    public function reject(Request $request): JsonResponse
    {
        $id = $request->input('id');
        $reason = (string) ($request->input('reason') ?? '');
        $idNum = filter_var($id, FILTER_VALIDATE_INT);
        if ($idNum === false) {
            return response()->json(['status' => 'error', 'message' => 'id is required'], 400);
        }

        if (trim($reason) === '') {
            return response()->json(['status' => 'error', 'message' => 'reason is required'], 400);
        }

        $pending = PendingUser::query()->find($idNum);
        if (!$pending || $pending->status !== 'pending') {
            return response()->json(['status' => 'error', 'message' => 'Pending user not found'], 404);
        }

        $pending->update([
            'status' => 'rejected',
            'rejection_reason' => $reason,
            'reviewed_at' => now('UTC'),
            'reviewed_by' => Auth::id(),
        ]);

        UserActionLogger::log('REJECT_USER', [
            'pendingId' => $pending->id,
            'email' => $pending->email,
            'reason' => $reason,
        ], Auth::id(), $request);

        return response()->json(['status' => 'success']);
    }

    public function updateStudent(Request $request, string $id): JsonResponse
    {
        $user = User::query()->find($id);
        if (!$user) {
            return response()->json(['status' => 'error', 'message' => 'User not found'], 404);
        }

        if ($user->role !== 'Student') {
            return response()->json(['status' => 'error', 'message' => 'User is not a student'], 400);
        }

        $payload = $request->all();
        $name = trim((string) ($payload['name'] ?? $payload['Name'] ?? $user->name));
        $username = trim((string) ($payload['username'] ?? $payload['Username'] ?? $user->username));
        $email = trim((string) ($payload['email'] ?? $payload['Email'] ?? $user->email));
        $studentId = trim((string) ($payload['student_id'] ?? $payload['studentId'] ?? $user->student_id ?? ''));
        $birthdayRaw = $payload['birthday'] ?? $payload['Birthday'] ?? $user->birthday;
        $status = (string) ($payload['status'] ?? $user->status);
        $newPassword = (string) ($payload['newPassword'] ?? $payload['new_password'] ?? '');
        $isSuspendedRaw = $payload['is_suspended'] ?? $payload['isSuspended'] ?? $user->is_suspended;
        $suspendedUntil = $payload['suspended_until'] ?? $payload['suspendedUntil'] ?? $user->suspended_until;
        $suspensionReason = $payload['suspension_reason'] ?? $payload['suspensionReason'] ?? $user->suspension_reason;

        if ($name === '' || $username === '' || $email === '') {
            return response()->json(['status' => 'error', 'message' => 'Name, username, and email are required'], 400);
        }

        $existing = User::query()
            ->where('id', '!=', $user->id)
            ->where(function ($q) use ($email, $username, $studentId) {
                $q->whereRaw('LOWER(email) = ?', [strtolower($email)])
                    ->orWhereRaw('LOWER(username) = ?', [strtolower($username)]);
                if (trim($studentId) !== '') {
                    $q->orWhere('student_id', $studentId);
                }
            })
            ->exists();
        if ($existing) {
            return response()->json(['status' => 'error', 'message' => 'Email, Username, or Student ID already exists'], 409);
        }

        $birthday = null;
        if ($birthdayRaw) {
            try {
                $birthday = \Illuminate\Support\Carbon::parse($birthdayRaw)->format('Y-m-d');
            } catch (\Throwable $e) {
                return response()->json(['status' => 'error', 'message' => 'Invalid birthday'], 422);
            }
        }

        $isSuspended = filter_var($isSuspendedRaw, FILTER_VALIDATE_BOOL, FILTER_NULL_ON_FAILURE);
        $isSuspended = $isSuspended === null ? (bool) $user->is_suspended : (bool) $isSuspended;
        $suspendedUntil = is_string($suspendedUntil) ? trim($suspendedUntil) : $suspendedUntil;
        if ($suspendedUntil === '') {
            $suspendedUntil = null;
        }
        $suspensionReason = is_string($suspensionReason) ? trim($suspensionReason) : $suspensionReason;
        if ($suspensionReason === '') {
            $suspensionReason = null;
        }

        $user->fill([
            'name' => $name,
            'username' => $username,
            'email' => $email,
            'student_id' => trim($studentId) !== '' ? $studentId : null,
            'birthday' => $birthday,
            'status' => $status,
            'is_suspended' => $isSuspended,
            'suspended_until' => $suspendedUntil,
            'suspension_reason' => $suspensionReason,
        ]);
        if (trim($newPassword) !== '') {
            $user->password = Hash::make($newPassword);
        }
        $user->save();

        UserActionLogger::log('UPDATE_STUDENT', [
            'id' => $user->id,
            'email' => $user->email,
            'studentId' => $user->student_id,
            'status' => $user->status,
        ], Auth::id(), $request);

        return response()->json(['status' => 'success', 'user' => $user]);
    }
}
