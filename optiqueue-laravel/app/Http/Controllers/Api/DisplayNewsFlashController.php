<?php

namespace App\Http\Controllers\Api;

use App\Models\LoginSetting;
use App\Models\NewsFlashItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DisplayNewsFlashController
{
    public function index(): JsonResponse
    {
        $settings = LoginSetting::query()->find(1)?->settings ?? [];
        $enabled = (bool) ($settings['newsFlashEnabled'] ?? false);

        $items = NewsFlashItem::query()
            ->orderBy('order')
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'status' => 'success',
            'enabled' => $enabled,
            'items' => $items,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $message = trim((string) $request->input('message', ''));
        if ($message === '') {
            return response()->json(['status' => 'error', 'message' => 'message is required'], 400);
        }

        $item = NewsFlashItem::query()->create([
            'message' => $message,
            'active' => (bool) $request->input('active', true),
            'order' => (int) $request->input('order', 0),
            'created_at' => now('UTC'),
        ]);

        return response()->json(['status' => 'success', 'item' => $item], 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $item = NewsFlashItem::query()->find($id);
        if (!$item) {
            return response()->json(['status' => 'error', 'message' => 'Not found'], 404);
        }

        $item->fill($request->only(['message', 'active', 'order']));
        $item->save();

        return response()->json(['status' => 'success', 'item' => $item]);
    }

    public function destroy(string $id): JsonResponse
    {
        $item = NewsFlashItem::query()->find($id);
        if (!$item) {
            return response()->json(['status' => 'error', 'message' => 'Not found'], 404);
        }

        $item->delete();

        return response()->json(['status' => 'success']);
    }

    public function setEnabled(Request $request): JsonResponse
    {
        $enabled = (bool) $request->input('enabled', false);

        $row = LoginSetting::query()->firstOrNew(['id' => 1]);
        $settings = $row->settings ?? [];
        $settings['newsFlashEnabled'] = $enabled;
        $row->settings = $settings;
        $row->updated_at = now('UTC');
        $row->save();

        return response()->json(['status' => 'success', 'enabled' => $enabled]);
    }
}

