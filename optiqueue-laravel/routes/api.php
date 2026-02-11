<?php

use App\Http\Controllers\Api\AdminLogsController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\ChatController;
use App\Http\Controllers\Api\CloudinarySignatureController;
use App\Http\Controllers\Api\CountersController;
use App\Http\Controllers\Api\CounterAssignedServicesController;
use App\Http\Controllers\Api\CounterQueueStatsController;
use App\Http\Controllers\Api\CounterSseController;
use App\Http\Controllers\Api\CronSettingsController;
use App\Http\Controllers\Api\CronWebhookController;
use App\Http\Controllers\Api\DepartmentsController;
use App\Http\Controllers\Api\DeveloperLicensesController;
use App\Http\Controllers\Api\DisplayNewsFlashController;
use App\Http\Controllers\Api\LoginSettingsController;
use App\Http\Controllers\Api\NotImplementedController;
use App\Http\Controllers\Api\PresenceController;
use App\Http\Controllers\Api\PublicQueueStatusController;
use App\Http\Controllers\Api\QueueAckCallsController;
use App\Http\Controllers\Api\QueueCallAgainController;
use App\Http\Controllers\Api\QueueCallController;
use App\Http\Controllers\Api\QueueCompleteController;
use App\Http\Controllers\Api\QueueDepartmentTicketsController;
use App\Http\Controllers\Api\QueueDisplayCallsController;
use App\Http\Controllers\Api\QueueDisplaySseController;
use App\Http\Controllers\Api\QueueGenerateTicketController;
use App\Http\Controllers\Api\QueueMissedController;
use App\Http\Controllers\Api\QueueRequeueController;
use App\Http\Controllers\Api\QueueStatusController;
use App\Http\Controllers\Api\QueueTicketSearchController;
use App\Http\Controllers\Api\TicketStatusSseController;
use App\Http\Controllers\Api\QueueTransferController;
use App\Http\Controllers\Api\QrScanController;
use App\Http\Controllers\Api\ServicesController;
use App\Http\Controllers\Api\StudentListController;
use App\Http\Controllers\Api\StudentRecentTicketsController;
use App\Http\Controllers\Api\StudentTicketStatusController;
use App\Http\Controllers\Api\StudentTicketStatusSseController;
use App\Http\Controllers\Api\TicketStatusController;
use App\Http\Controllers\Api\UploadController;
use App\Http\Controllers\Api\UsersController;
use App\Http\Controllers\Api\VideosController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')->group(function () {
    Route::any('activate', [NotImplementedController::class, 'handle']);
    Route::any('activate/check', [NotImplementedController::class, 'handle']);
    Route::any('sync-tickets', [NotImplementedController::class, 'handle']);
    Route::get('logs', [AdminLogsController::class, 'index']);
});

Route::prefix('analytics')->group(function () {
    Route::get('daily', [AnalyticsController::class, 'daily']);
    Route::get('monthly', [AnalyticsController::class, 'monthly']);
});

Route::prefix('auth')->group(function () {
    Route::any('{any}', [NotImplementedController::class, 'handle'])->where('any', '.*');
});

Route::prefix('chat')->middleware(['web', 'auth'])->group(function () {
    Route::post('close', [ChatController::class, 'close']);
    Route::get('conversations', [ChatController::class, 'conversations']);
    Route::any('conversations/sse', [NotImplementedController::class, 'handle']);
    Route::get('conversations/{id}', [ChatController::class, 'conversation']);
    Route::any('conversations/{id}/read', [NotImplementedController::class, 'handle']);
    Route::any('conversations/{id}/sse', [NotImplementedController::class, 'handle']);
    Route::patch('conversations/{id}/status', [ChatController::class, 'updateStatus']);
    Route::any('me', [NotImplementedController::class, 'handle']);
    Route::post('messages/{id}/react', [ChatController::class, 'react']);
    Route::any('pusher-auth', [NotImplementedController::class, 'handle']);
    Route::post('uploads/cloudinary/signature', CloudinarySignatureController::class);
    Route::post('send', [ChatController::class, 'send']);
    Route::post('start', [ChatController::class, 'start']);
    Route::get('unread', [ChatController::class, 'unreadCount']);
    Route::get('unread/sse', [ChatController::class, 'unreadSse']);
});

Route::middleware(['web', 'auth'])->post('presence/heartbeat', [PresenceController::class, 'heartbeat']);

Route::prefix('counters')->group(function () {
    Route::get('break-status', [CountersController::class, 'breakStatusAll']);
    Route::any('break-status/sse', [NotImplementedController::class, 'handle']);
    Route::get('', [CountersController::class, 'index']);
    Route::post('', [CountersController::class, 'store']);
    Route::get('{id}', [CountersController::class, 'show']);
    Route::put('{id}', [CountersController::class, 'update']);
    Route::delete('{id}', [CountersController::class, 'destroy']);
    Route::get('{id}/assigned-services', CounterAssignedServicesController::class);
    Route::post('{id}/break/start', [CountersController::class, 'breakStart']);
    Route::post('{id}/break/end', [CountersController::class, 'breakEnd']);
    Route::get('{id}/break/status', [CountersController::class, 'breakStatus']);
    Route::any('{id}/details', [NotImplementedController::class, 'handle']);
    Route::get('{id}/queue-stats', CounterQueueStatsController::class);
    Route::get('{id}/sse', CounterSseController::class);
});

Route::prefix('cron')->group(function () {
    Route::any('reset-credits', [NotImplementedController::class, 'handle']);
    Route::get('run', [CronWebhookController::class, 'run']);
});

Route::prefix('departments')->group(function () {
    Route::get('', [DepartmentsController::class, 'index']);
    Route::post('', [DepartmentsController::class, 'store']);
    Route::get('{id}', [DepartmentsController::class, 'show']);
    Route::put('{id}', [DepartmentsController::class, 'update']);
    Route::delete('{id}', [DepartmentsController::class, 'destroy']);
});

Route::prefix('developer')->group(function () {
    Route::get('licenses', [DeveloperLicensesController::class, 'index']);
    Route::post('licenses', [DeveloperLicensesController::class, 'issue']);
});

Route::prefix('display')->group(function () {
    Route::get('news-flash', [DisplayNewsFlashController::class, 'index']);
    Route::post('news-flash', [DisplayNewsFlashController::class, 'store']);
    Route::put('news-flash/{id}', [DisplayNewsFlashController::class, 'update']);
    Route::delete('news-flash/{id}', [DisplayNewsFlashController::class, 'destroy']);
    Route::post('news-flash/enabled', [DisplayNewsFlashController::class, 'setEnabled']);
});

Route::any('forgot-password', [NotImplementedController::class, 'handle']);

Route::prefix('qr-scan')->group(function () {
    Route::post('create', [QrScanController::class, 'create']);
    Route::get('check/sse', [QrScanController::class, 'checkSse']);
    Route::post('mark', [QrScanController::class, 'markAsScanned']);
});

Route::prefix('queue')->group(function () {
    Route::any('', [NotImplementedController::class, 'handle']);
    Route::post('ack-calls', QueueAckCallsController::class);
    Route::match(['get', 'post'], 'call', QueueCallController::class);
    Route::post('call-again', QueueCallAgainController::class);
    Route::post('complete', QueueCompleteController::class);
    Route::get('department-tickets', QueueDepartmentTicketsController::class);
    Route::get('display-calls', QueueDisplayCallsController::class);
    Route::get('display-sse', QueueDisplaySseController::class);
    Route::post('generate-ticket', QueueGenerateTicketController::class);
    Route::post('missed', QueueMissedController::class);
    Route::get('public-status', PublicQueueStatusController::class);
    Route::any('public-status/sse', [NotImplementedController::class, 'handle']);
    Route::get('queue-status', QueueStatusController::class);
    Route::post('requeue', QueueRequeueController::class);
    Route::get('search-ticket', QueueTicketSearchController::class);
    Route::get('ticket-status', TicketStatusController::class);
    Route::get('ticket-status/sse', TicketStatusSseController::class);
    Route::post('transfer', QueueTransferController::class);
});

Route::any('reset-password', [NotImplementedController::class, 'handle']);

Route::prefix('services')->group(function () {
    Route::get('', [ServicesController::class, 'index']);
    Route::post('', [ServicesController::class, 'store']);
    Route::get('{id}', [ServicesController::class, 'show']);
    Route::put('{id}', [ServicesController::class, 'update']);
    Route::delete('{id}', [ServicesController::class, 'destroy']);
});

Route::prefix('settings')->group(function () {
    Route::get('login', [LoginSettingsController::class, 'show']);
    Route::put('login', [LoginSettingsController::class, 'update']);
});

Route::prefix('settings/cron')->middleware(['web', 'auth', 'role:Administrator,Staff'])->group(function () {
    Route::get('', [CronSettingsController::class, 'show']);
    Route::post('run/credits-reset', [CronSettingsController::class, 'runCreditsReset']);
    Route::get('schedule-list', [CronSettingsController::class, 'scheduleList']);
    Route::post('generate-token', [CronSettingsController::class, 'generateToken']);
});

use App\Http\Controllers\Api\StudentNotificationsController;

Route::prefix('student')->group(function () {
    Route::middleware(['web', 'auth', 'role:Student'])->group(function () {
        Route::get('notifications', [StudentNotificationsController::class, 'index']);
        Route::get('recent-tickets', StudentRecentTicketsController::class);
        Route::get('ticket-status', StudentTicketStatusController::class);
        Route::get('ticket-status/sse', StudentTicketStatusSseController::class);
    });
    Route::any('status', [NotImplementedController::class, 'handle']);
    Route::any('status/sse', [NotImplementedController::class, 'handle']);
    Route::middleware(['web', 'auth', 'role:Administrator,Staff'])->group(function () {
        Route::get('student-list', [StudentListController::class, 'index']);
        Route::post('student-list/clear', [StudentListController::class, 'clear']);
        Route::post('student-list/import', [StudentListController::class, 'import']);
    });
    Route::any('tickets', [NotImplementedController::class, 'handle']);
});

Route::post('upload', [UploadController::class, 'handle']);
Route::get('uploads/{path}', [UploadController::class, 'show'])->where('path', '.*');
Route::middleware(['web', 'auth'])->post('uploads/presign', [UploadController::class, 'presign']);

Route::middleware(['web', 'auth', 'role:Administrator,Staff'])->group(function () {
    Route::post('uploads/cloudinary/signature', CloudinarySignatureController::class);
});

Route::prefix('users')->group(function () {
    Route::middleware(['web', 'auth', 'role:Administrator,Staff'])->group(function () {
        Route::get('', [UsersController::class, 'index']);
        Route::post('', [UsersController::class, 'store']);
        Route::post('approve', [UsersController::class, 'approve']);
        Route::post('reject', [UsersController::class, 'reject']);
        Route::post('lift-ban', [UsersController::class, 'liftBan']);
        Route::put('student/{id}', [UsersController::class, 'updateStudent']);
        Route::get('{id}', [UsersController::class, 'show']);
        Route::put('{id}', [UsersController::class, 'update']);
        Route::delete('{id}', [UsersController::class, 'destroy']);
    });
    Route::any('pending/{id}', [NotImplementedController::class, 'handle']);
});

Route::prefix('videos')->group(function () {
    Route::get('', [VideosController::class, 'index']);
    Route::put('', [VideosController::class, 'bulkUpdate']);
    Route::delete('', [VideosController::class, 'destroyBody']);
    Route::post('save', [VideosController::class, 'save']);
    Route::post('select', [VideosController::class, 'select']);
    Route::get('select', [VideosController::class, 'selectGet']);
    Route::post('volume', [VideosController::class, 'volume']);
    Route::post('upload-signature', [VideosController::class, 'uploadSignature']);
    Route::get('{id}', [VideosController::class, 'show']);
    Route::put('{id}', [VideosController::class, 'update']);
    Route::delete('{id}', [VideosController::class, 'destroy']);
});

Route::prefix('webhooks')->group(function () {
    Route::any('email', [NotImplementedController::class, 'handle']);
});
