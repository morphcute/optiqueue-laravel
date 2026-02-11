<?php

namespace App\Http\Controllers\Api;

use App\Models\QrScan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class QrScanController
{
    public function create(Request $request): JsonResponse
    {
        $request->validate([
            'token' => 'required|string|max:255',
        ]);

        try {
            $qrScan = QrScan::query()->create([
                'token' => $request->input('token'),
                'scanned' => false,
                'scanned_at' => null,
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'QR scan record created',
                'token' => $qrScan->token,
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to create QR scan record', [
                'error' => $e->getMessage(),
                'token' => $request->input('token'),
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to create QR scan record',
            ], 500);
        }
    }

    public function checkSse(Request $request): \Symfony\Component\HttpFoundation\StreamedResponse
    {
        $token = $request->query('token');
        
        if (!$token) {
            return response()->stream(function () {
                echo "data: " . json_encode(['error' => 'Token is required']) . "\n\n";
                flush();
            }, 200, [
                'Content-Type' => 'text/event-stream',
                'Cache-Control' => 'no-cache',
                'X-Accel-Buffering' => 'no',
            ]);
        }

        return response()->stream(function () use ($token) {
            $startTime = time();
            $maxRuntime = 300; // 5 minutes
            $checkInterval = 1; // Check every second

            while (time() - $startTime < $maxRuntime) {
                try {
                    $qrScan = QrScan::query()->where('token', $token)->first();
                    
                    if ($qrScan && $qrScan->scanned) {
                        echo "event: status\n";
                        echo "data: " . json_encode(['scanned' => true]) . "\n\n";
                        flush();
                        break;
                    }

                    // Send heartbeat to keep connection alive
                    echo "event: heartbeat\n";
                    echo "data: " . json_encode(['time' => time()]) . "\n\n";
                    flush();

                } catch (\Exception $e) {
                    echo "event: error\n";
                    echo "data: " . json_encode(['error' => 'Database error']) . "\n\n";
                    flush();
                    break;
                }

                ob_flush();
                flush();
                sleep($checkInterval);
            }

            // Send close event
            echo "event: close\n";
            echo "data: " . json_encode(['reason' => 'timeout']) . "\n\n";
            flush();

        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-cache',
            'X-Accel-Buffering' => 'no',
            'Connection' => 'keep-alive',
        ]);
    }

    public function markAsScanned(Request $request): JsonResponse
    {
        $request->validate([
            'token' => 'required|string|max:255',
        ]);

        try {
            $qrScan = QrScan::query()->where('token', $request->input('token'))->first();

            if (!$qrScan) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'QR scan record not found',
                ], 404);
            }

            if ($qrScan->scanned) {
                return response()->json([
                    'status' => 'success',
                    'message' => 'QR code already scanned',
                    'already_scanned' => true,
                ]);
            }

            $qrScan->update([
                'scanned' => true,
                'scanned_at' => now(),
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'QR code marked as scanned',
            ]);
        } catch (\Exception $e) {
            Log::error('Failed to mark QR code as scanned', [
                'error' => $e->getMessage(),
                'token' => $request->input('token'),
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to mark QR code as scanned',
            ], 500);
        }
    }
}