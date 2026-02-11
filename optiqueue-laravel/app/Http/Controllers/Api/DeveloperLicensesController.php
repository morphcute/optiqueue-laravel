<?php

namespace App\Http\Controllers\Api;

use App\Models\IssuedLicense;
use App\Models\License;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class DeveloperLicensesController
{
    public function index(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'licenses' => License::query()->orderByDesc('id')->get(),
            'issued' => IssuedLicense::query()->orderByDesc('id')->get(),
        ]);
    }

    public function issue(Request $request): JsonResponse
    {
        $clientEmail = $request->input('client_email');
        $planType = (string) ($request->input('plan_type') ?? 'TRIAL');
        $daysValid = (int) ($request->input('days_valid') ?? 30);

        $key = strtoupper(Str::random(20));

        $issued = IssuedLicense::query()->create([
            'key' => $key,
            'client_email' => $clientEmail ?: null,
            'plan_type' => $planType !== '' ? $planType : 'TRIAL',
            'days_valid' => max(1, $daysValid),
            'is_redeemed' => false,
            'created_at' => now('UTC'),
        ]);

        return response()->json(['status' => 'success', 'issued' => $issued], 201);
    }
}

