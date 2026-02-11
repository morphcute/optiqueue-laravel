<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\StudentDashboardController;
use App\Http\Controllers\Api\ChatController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| contains the "web" middleware group. Now create something great!
|
*/

Route::get('/', function (Request $request) {
    $user = $request->user();
    if ($user) {
        if (($user->role ?? '') === 'Student') {
            return redirect('/student/dashboard');
        }
        return redirect('/dashboard');
    }
    return redirect()->route('login');
});

Route::get('/public-queue', fn() => Inertia::render('PublicQueue/Index'));
Route::get('/terms-of-service', fn() => Inertia::render('Legal/TermsOfService'));
Route::get('/privacy-policy', fn() => Inertia::render('Legal/PrivacyPolicy'));
Route::get('/ticket', fn(Request $request) => Inertia::render('Ticket/Index', [
    'token' => (string) $request->query('token', ''),
]));

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // Admin / Staff Routes
    Route::middleware(['role:Administrator,Staff'])->group(function () {
        Route::get('/chat', [ChatController::class, 'index'])->name('chat.index');

        // Display System (Public-facing but managed by staff)
        Route::get('/display', fn() => Inertia::render('Display/Index'));
        Route::get('/display/queue', fn() => Inertia::render('Display/Queue'));
        Route::get('/display/users-ticket', fn() => Inertia::render('Display/UsersTicket'));

        // Departments
        Route::get('/department/departments', fn() => Inertia::render('Department/Index'));
        Route::get('/department/new', fn() => Inertia::render('Department/New'));
        Route::get('/department/departments/{id}', fn($id) => Inertia::render('Department/Edit', ['id' => $id]));

        // Services
        Route::get('/services/service', fn() => Inertia::render('Services/Index'));
        Route::get('/services/new', fn() => Inertia::render('Services/New'));
        Route::get('/services/edit/{id}', fn($id) => Inertia::render('Services/Edit', ['id' => $id]));

        // Counters
        Route::get('/counter/counters', fn() => Inertia::render('Counter/Index'));
        Route::get('/counter/new', fn() => Inertia::render('Counter/New'));
        Route::get('/counter/edit/{id}', fn($id) => Inertia::render('Counter/Edit', ['id' => $id]));

        // Users
        Route::get('/users/user', fn() => Inertia::render('Users/Index'));
        Route::get('/users/banned', fn() => Inertia::render('Users/Banned'));
        Route::get('/users/new', fn() => Inertia::render('Users/New'));
        Route::get('/users/import-student-list', fn() => Inertia::render('Users/ImportStudentList'));
        Route::get('/users/edit/{id}', fn($id) => Inertia::render('Users/Edit', ['id' => $id]));
        Route::get('/users/edit-student/{id}', fn($id) => Inertia::render('Users/EditStudent', ['id' => $id]));

        // Call System
        Route::get('/call/queue', fn() => Inertia::render('Call/Queue'));
        Route::get('/call/window', fn() => Inertia::render('Call/Window'));

        // Display Settings & Pages
        Route::get('/display/layout', fn() => Inertia::render('Display/Layout'));
        Route::get('/display/news-flash', fn() => Inertia::render('Display/NewsFlash'));
        
        // Video Advertisements
        Route::get('/video-advertisement/list', fn() => Inertia::render('VideoAdvertisement/List'));
        Route::get('/video-advertisement/new', fn() => Inertia::render('VideoAdvertisement/New'));
        Route::get('/video-advertisement/edit/{id}', fn($id) => Inertia::render('VideoAdvertisement/Edit', ['id' => $id]));

        // Analytics
        Route::get('/monthly-graph/daily', fn() => Inertia::render('MonthlyGraph/Daily'));
        Route::get('/monthly-graph/monthly', fn() => Inertia::render('MonthlyGraph/Monthly'));
        
        // System Settings
        Route::get('/settings/login', fn() => Inertia::render('Admin/LoginSettings'));
        Route::get('/admin/logs', fn() => Inertia::render('Admin/Logs'));
        Route::get('/developer/licenses', fn() => Inertia::render('Developer/Licenses'));
    });
});

Route::middleware(['auth', 'role:Student'])->group(function () {
    Route::get('/student/dashboard', [StudentDashboardController::class, 'index']);
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
    Route::get('/account-settings', fn() => Inertia::render('Account/Settings'))->name('account.settings');
});

require __DIR__.'/auth.php';
