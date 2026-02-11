<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\LoginSetting;
use App\Models\PendingUser;
use App\Models\StudentList;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules;
use Inertia\Inertia;
use Inertia\Response;

class RegisteredUserController extends Controller
{
    /**
     * Display the registration view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/Register');
    }

    /**
     * Handle an incoming registration request.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|lowercase|email|max:255|unique:'.User::class,
            'username' => 'required|string|max:255',
            'birthday' => 'required|date',
            'aid' => 'required|string|max:255',
            'password' => ['required', 'confirmed', 'min:8', Rules\Password::defaults()],
        ]);

        $name = trim((string) $request->input('name'));
        $email = trim((string) $request->input('email'));
        $username = trim((string) $request->input('username'));
        $birthday = $request->date('birthday');
        $aid = trim((string) $request->input('aid'));

        $studentInList = StudentList::query()
            ->whereRaw('LOWER(full_name) = ?', [strtolower($name)])
            ->whereDate('birthday', '=', $birthday)
            ->whereRaw('LOWER(aid) = ?', [strtolower($aid)])
            ->where('status', 'active')
            ->exists();
        if (!$studentInList) {
            return back()->withErrors([
                'aid' => 'This student is not in the Student List. Please make sure your Full Name, Birthday, and Student ID Number match the school records.',
            ]);
        }

        $existingUsername = User::query()->whereRaw('LOWER(username) = ?', [strtolower($username)])->exists();
        if ($existingUsername) {
            return back()->withErrors(['username' => 'Username already exists. Please choose a different username.']);
        }

        $pendingAid = PendingUser::query()->whereRaw('LOWER(aid) = ?', [strtolower($aid)])->exists();
        if ($pendingAid) {
            return back()->withErrors(['aid' => 'This Student ID is already registered or pending approval.']);
        }

        $pendingUsername = PendingUser::query()->whereRaw('LOWER(username) = ?', [strtolower($username)])->exists();
        if ($pendingUsername) {
            return back()->withErrors(['username' => 'A registration with this username is already pending approval.']);
        }

        $pendingEmail = PendingUser::query()->whereRaw('LOWER(email) = ?', [strtolower($email)])->exists();
        if ($pendingEmail) {
            return back()->withErrors(['email' => 'A registration with this email is already pending approval.']);
        }

        PendingUser::query()->create([
            'name' => $name,
            'email' => $email,
            'username' => $username,
            'password' => Hash::make((string) $request->input('password')),
            'birthday' => $birthday,
            'aid' => $aid,
            'status' => 'pending',
            'created_at' => now('UTC'),
        ]);

        try {
            $row = LoginSetting::query()->find(1);
            $settings = is_array($row?->settings) ? $row->settings : [];

            $enabled = $settings['enableRegisterEmail'] ?? true;
            $enabled = filter_var($enabled, FILTER_VALIDATE_BOOL, FILTER_NULL_ON_FAILURE);
            $enabled = $enabled === null ? true : (bool) $enabled;

            if ($enabled) {
                $appName = trim((string) ($settings['appName'] ?? 'OptiQueue'));
                $fromAddress = trim((string) ($settings['emailFromAddress'] ?? ''));
                $fromName = trim((string) ($settings['emailFromName'] ?? ''));
                $adminEmail = trim((string) ($settings['adminEmail'] ?? ''));
                $subject = trim((string) ($settings['registerEmailSubject'] ?? 'We received your OptiQueue registration'));
                $html = (string) ($settings['registerEmailHtml'] ?? '');
                if (trim($html) === '') {
                    $html = '<p>Hello {{name}},</p><p>We received your registration and it is pending administrator approval.</p>';
                }

                $loginUrl = url('/login');
                $replacements = [
                    '{{appName}}' => e($appName),
                    '{{name}}' => e($name),
                    '{{username}}' => e($username),
                    '{{email}}' => e($email),
                    '{{aid}}' => e($aid),
                    '{{loginUrl}}' => e($loginUrl),
                ];
                $htmlResolved = str_replace(array_keys($replacements), array_values($replacements), $html);

                Mail::send([], [], function ($message) use ($email, $name, $fromAddress, $fromName, $adminEmail, $subject, $htmlResolved) {
                    $message->to($email, $name)->subject($subject);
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

        return redirect()->route('login')->with('status', 'Registration submitted. Please wait for Administrator approval.');
    }
}
