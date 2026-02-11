<?php

namespace App\Http\Controllers\Api;

use App\Models\LoginSetting;
use App\Models\Video;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VideosController
{
    public function index(): JsonResponse
    {
        $settings = LoginSetting::query()->find(1)?->settings ?? [];
        $volumeStored = (float) ($settings['videoVolume'] ?? 1);
        $volumePercent = (int) round(max(0, min(1, $volumeStored)) * 100);
        $videos = Video::query()->orderByDesc('id')->get();

        return response()->json([
            'status' => 'success',
            'videos' => $videos->map(fn (Video $v) => $this->serializeVideo($v))->values(),
            'volume' => $volumePercent,
            'legacy' => [
                'videos' => $videos,
                'volume' => $volumeStored,
            ],
        ]);
    }

    public function save(Request $request): JsonResponse
    {
        $title = trim((string) $request->input('title', ''));
        $url = trim((string) $request->input('url', ''));
        $isLoop = (bool) ($request->has('loop') ? $request->input('loop') : $request->input('is_loop', false));

        if ($title === '' || $url === '') {
            return response()->json(['status' => 'error', 'message' => 'title and url are required'], 400);
        }

        $video = Video::query()->create([
            'title' => $title,
            'url' => $url,
            'is_loop' => $isLoop,
            'is_selected' => false,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Video saved',
            'status' => 'success',
            'video' => $this->serializeVideo($video),
            'legacy' => ['video' => $video],
        ], 201);
    }

    public function show(string $id): JsonResponse
    {
        $video = Video::query()->find($id);
        if (!$video) {
            return response()->json(['error' => 'Video not found'], 404);
        }

        return response()->json([
            'video' => $this->serializeVideo($video),
            'legacy' => ['video' => $video],
        ]);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $video = Video::query()->find($id);
        if (!$video) {
            return response()->json(['error' => 'Video not found'], 404);
        }

        $payload = $request->all();

        if (array_key_exists('title', $payload)) {
            $video->title = trim((string) $payload['title']);
        }
        if (array_key_exists('url', $payload)) {
            $video->url = trim((string) $payload['url']);
        }

        if (array_key_exists('loop', $payload) || array_key_exists('is_loop', $payload) || array_key_exists('isLoop', $payload)) {
            $loop = $payload['loop'] ?? $payload['is_loop'] ?? $payload['isLoop'];
            $video->is_loop = (bool) $loop;
        }

        if (array_key_exists('selected', $payload) || array_key_exists('is_selected', $payload) || array_key_exists('isSelected', $payload)) {
            $selected = $payload['selected'] ?? $payload['is_selected'] ?? $payload['isSelected'];
            $video->is_selected = (bool) $selected;
        }

        if ($video->is_selected) {
            DB::transaction(function () use ($video) {
                Video::query()->where('is_selected', true)->whereKeyNot($video->id)->update(['is_selected' => false]);
                $video->save();
            });

            return response()->json([
                'success' => true,
                'status' => 'success',
                'video' => $this->serializeVideo($video->fresh()),
                'legacy' => ['video' => $video->fresh()],
            ]);
        }

        $video->save();

        return response()->json([
            'success' => true,
            'status' => 'success',
            'video' => $this->serializeVideo($video),
            'legacy' => ['video' => $video],
        ]);
    }

    public function destroy(string $id): JsonResponse
    {
        $video = Video::query()->find($id);
        if (!$video) {
            return response()->json(['error' => 'Video not found'], 404);
        }

        $video->delete();

        return response()->json(['success' => true, 'status' => 'success']);
    }

    public function destroyBody(Request $request): JsonResponse
    {
        $id = $request->input('id');
        $idNum = filter_var($id, FILTER_VALIDATE_INT);
        if ($idNum === false) {
            return response()->json(['error' => 'id is required'], 400);
        }

        $video = Video::query()->find($idNum);
        if (!$video) {
            return response()->json(['error' => 'Video not found'], 404);
        }

        $video->delete();

        return response()->json(['success' => true]);
    }

    public function bulkUpdate(Request $request): JsonResponse
    {
        $reset = $request->input('reset');
        if ($reset === 'select') {
            Video::query()->update(['is_selected' => false]);
            return response()->json(['success' => true]);
        }
        if ($reset === 'loop') {
            Video::query()->update(['is_loop' => false]);
            return response()->json(['success' => true]);
        }

        $id = $request->input('id');
        $idNum = filter_var($id, FILTER_VALIDATE_INT);
        if ($idNum === false) {
            return response()->json(['error' => 'id is required'], 400);
        }

        $video = Video::query()->find($idNum);
        if (!$video) {
            return response()->json(['error' => 'Video not found'], 404);
        }

        if ($request->has('loop')) {
            $video->is_loop = (bool) $request->input('loop');
        }
        if ($request->has('selected')) {
            $video->is_selected = (bool) $request->input('selected');
        }

        if ($video->is_selected) {
            DB::transaction(function () use ($video) {
                Video::query()->where('is_selected', true)->whereKeyNot($video->id)->update(['is_selected' => false]);
                $video->save();
            });
        } else {
            $video->save();
        }

        return response()->json(['success' => true, 'video' => $this->serializeVideo($video->fresh())]);
    }

    public function select(Request $request): JsonResponse
    {
        $id = $request->input('id');
        $idNum = filter_var($id, FILTER_VALIDATE_INT);
        if ($idNum === false) {
            return response()->json(['error' => 'id is required'], 400);
        }

        $video = Video::query()->find($idNum);
        if (!$video) {
            return response()->json(['error' => 'Video not found'], 404);
        }

        DB::transaction(function () use ($video) {
            Video::query()->where('is_selected', true)->whereKeyNot($video->id)->update(['is_selected' => false]);
            $video->is_selected = true;
            $video->save();
        });

        return response()->json([
            'success' => true,
            'message' => 'Video selected',
            'video' => $this->serializeVideo($video->fresh()),
        ]);
    }

    public function selectGet(Request $request): JsonResponse
    {
        $id = $request->query('id');
        $idNum = filter_var($id, FILTER_VALIDATE_INT);
        if ($idNum === false) {
            return response()->json(['error' => 'id is required'], 400);
        }

        $video = Video::query()->find($idNum);
        if (!$video) {
            return response()->json([
                'error' => 'Video not found',
                'availableVideos' => Video::query()->orderByDesc('id')->get(['id', 'title', 'url']),
            ], 404);
        }

        DB::transaction(function () use ($video) {
            Video::query()->where('is_selected', true)->whereKeyNot($video->id)->update(['is_selected' => false]);
            $video->is_selected = true;
            $video->save();
        });

        return response()->json([
            'success' => true,
            'message' => 'Video selected',
            'video' => $this->serializeVideo($video->fresh()),
        ]);
    }

    public function volume(Request $request): JsonResponse
    {
        $volume = $request->input('volume');
        $volumeNum = is_numeric($volume) ? (float) $volume : null;
        if ($volumeNum === null) {
            return response()->json(['status' => 'error', 'message' => 'volume is required'], 400);
        }

        $normalized = $volumeNum <= 1 ? $volumeNum : ($volumeNum / 100);
        $normalized = max(0, min(1, $normalized));

        $row = LoginSetting::query()->firstOrNew(['id' => 1]);
        $settings = $row->settings ?? [];
        $settings['videoVolume'] = $normalized;
        $row->settings = $settings;
        $row->updated_at = now('UTC');
        $row->save();

        $percent = (int) round($settings['videoVolume'] * 100);

        return response()->json([
            'status' => 'success',
            'message' => 'Volume updated',
            'volume' => $percent,
        ]);
    }

    public function uploadSignature(): JsonResponse
    {
        $cloudName = (string) env('CLOUDINARY_CLOUD_NAME', '');
        $apiKey = (string) env('CLOUDINARY_API_KEY', '');
        $apiSecret = (string) env('CLOUDINARY_API_SECRET', '');
        $folder = (string) env('CLOUDINARY_VIDEO_FOLDER', 'video-advertisements');

        if ($cloudName === '' || $apiKey === '' || $apiSecret === '') {
            return response()->json([
                'status' => 'error',
                'message' => 'Cloudinary is not configured',
            ], 501);
        }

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

    private function serializeVideo(Video $video): array
    {
        return [
            'id' => (int) $video->id,
            'title' => (string) $video->title,
            'url' => (string) $video->url,
            'isLoop' => $video->is_loop ? 1 : 0,
            'isSelected' => $video->is_selected ? 1 : 0,
        ];
    }
}
