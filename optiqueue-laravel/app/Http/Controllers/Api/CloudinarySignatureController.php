<?php

namespace App\Http\Controllers\Api;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CloudinarySignatureController
{
    public function __invoke(Request $request): JsonResponse
    {
        $cloudName = (string) env('CLOUDINARY_CLOUD_NAME', '');
        $apiKey = (string) env('CLOUDINARY_API_KEY', '');
        $apiSecret = (string) env('CLOUDINARY_API_SECRET', '');

        if ($cloudName === '' || $apiKey === '' || $apiSecret === '') {
            return response()->json([
                'status' => 'error',
                'message' => 'Cloudinary is not configured',
            ], 501);
        }

        $type = trim((string) $request->input('type', 'branding'));

        $folder = match ($type) {
            'logo' => (string) env('CLOUDINARY_BRANDING_FOLDER', 'login-settings'),
            'banner' => (string) env('CLOUDINARY_BRANDING_FOLDER', 'login-settings'),
            'favicon' => (string) env('CLOUDINARY_BRANDING_FOLDER', 'login-settings'),
            'background' => (string) env('CLOUDINARY_BRANDING_FOLDER', 'login-settings'),
            'chat' => (string) env('CLOUDINARY_CHAT_FOLDER', 'chat-attachments'),
            default => (string) env('CLOUDINARY_BRANDING_FOLDER', 'login-settings'),
        };

        $timestamp = now('UTC')->timestamp;
        $signature = sha1("folder={$folder}&timestamp={$timestamp}{$apiSecret}");

        return response()->json([
            'signature' => $signature,
            'timestamp' => $timestamp,
            'cloudName' => $cloudName,
            'apiKey' => $apiKey,
            'folder' => $folder,
        ]);
    }
}
