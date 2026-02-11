<?php

namespace App\Http\Controllers\Api;

use App\Models\LoginSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LoginSettingsController
{
    public function show(): JsonResponse
    {
        $row = LoginSetting::query()->find(1);
        $settings = $row?->settings ?? [];

        return response()->json([
            'status' => 'success',
            'settings' => array_merge([
                'appName' => config('app.name', 'OptiQueue'),
                'logoUrl' => null,
                'bannerUrl' => null,
                'faviconUrl' => null,
                'kioskBannerUrl' => null,

                'backgroundUrl' => null,
                'primaryColor' => '#2563eb',
                'accentColor' => '#22c55e',

                'bannerHeadline1' => 'Welcome to',
                'bannerHeadline2' => config('app.name', 'OptiQueue'),
                'bannerSubtext' => 'Sign in to manage queues, counters, and analytics.',

                'loginTitle' => 'Welcome',
                'loginSubtitle' => 'Sign in to continue',
                'loginHeadline' => 'Sign In',
                'loginSubheadline' => 'Access your OptiQueue account to manage queues and services',
                'description' => 'Sign in to manage queues, counters, and analytics.',
                'googleAuthUrl' => null,
                'enableGoogleAuth' => true,
                'enableUsernameLogin' => true,
                'feature1Title' => 'Real-Time Tracking',
                'feature1Desc' => 'Monitor queue progress and wait times instantly across all services.',
                'feature1Icon' => 'clock',
                'feature2Title' => 'Multi-Counter Management',
                'feature2Desc' => 'Efficiently register, call, transfer, and end service across counters.',
                'feature2Icon' => 'clipboard',
                'feature3Title' => 'Data & Analytics',
                'feature3Desc' => 'Track peak hours, average wait times, and service efficiency metrics.',
                'feature3Icon' => 'chart',

                'registerTitle' => 'Student Registration',
                'registerSubtitle' => 'Enter details below to create your account',
                'registerNoticeTitle' => 'Verification Required',
                'registerNoticeMessage' => 'Your Full Name, Birthday, and Student ID must match school records.',
                'termsUrl' => '/terms-of-service',
                'privacyUrl' => '/privacy-policy',
                'enableLegalLinks' => true,
                'emailFromAddress' => null,
                'emailFromName' => null,
                'adminEmail' => null,
                'enableApprovalEmail' => true,
                'approvalEmailSubject' => 'Your OptiQueue account has been approved',
                'approvalEmailHtml' => '<p>Hello {{name}},</p><p>Your OptiQueue account has been approved. You can now sign in using your email or username.</p><p><a href="{{loginUrl}}">Sign in</a></p>',
                'enableRegisterEmail' => true,
                'registerEmailSubject' => 'We received your OptiQueue registration',
                'registerEmailHtml' => '<p>Hello {{name}},</p><p>We received your registration and it is pending administrator approval.</p><p>Student ID: {{aid}}</p><p>You will receive another email once your account is approved.</p>',

                'publicQueueUrl' => '/public-queue',
                'ticketUrl' => '/ticket',
                'newsFlashEnabled' => false,
                'videoVolume' => 1,
                'displayLayout' => 'design1',
                'ticketHeaderLine1' => 'MANUEL S. ENVERGA UNIVERSITY FOUNDATION',
                'ticketHeaderLine2' => 'FOUNDATION - CANDELARIA INC.',
                'kioskStep1Title' => 'OptiQueue - Optimize Your Flow',
                'kioskWelcomeText' => 'Welcome to the Queue System.',
                'kioskSubtext' => 'We are committed to providing efficient and courteous service.',
                'displayHeaderLine1' => 'MANUEL S. ENVERGA UNIVERSITY',
                'displayHeaderLine2' => 'FOUNDATION - CANDELARIA INC.',
                'displayFooterText' => '© '.now('UTC')->format('Y').' OptiQueue. All rights reserved.',

                'cronCreditsResetEnabled' => true,
                'cronCreditsResetTime' => '00:00',
                'cronTimezone' => 'Asia/Manila',
                'cronCreditsPerDay' => 5,
                'cronLastCreditsResetRanAt' => null,
                'cronWebhookToken' => null,
            ], $settings),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $settings = $request->input('settings', []);
        if (!is_array($settings)) {
            return response()->json(['status' => 'error', 'message' => 'settings must be an object'], 400);
        }

        $row = LoginSetting::query()->firstOrNew(['id' => 1]);
        $existing = is_array($row->settings) ? $row->settings : [];
        $row->settings = array_merge($existing, $settings);
        $row->updated_at = now('UTC');
        $row->save();

        return response()->json(['status' => 'success', 'settings' => $row->settings]);
    }
}
