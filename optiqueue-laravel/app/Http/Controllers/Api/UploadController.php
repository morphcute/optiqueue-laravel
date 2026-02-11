<?php

namespace App\Http\Controllers\Api;

use Aws\S3\S3Client;
use App\Http\Controllers\Controller;
use Illuminate\Filesystem\FilesystemManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\File\UploadedFile as SymfonyUploadedFile;
use Symfony\Component\HttpFoundation\Response;

class UploadController extends Controller
{
    public function handle(Request $request): JsonResponse
    {
        $incoming = $request->files->get('file');
        if ($incoming instanceof SymfonyUploadedFile && !$incoming->isValid()) {
            $limits = sprintf(
                'PHP limits: upload_max_filesize=%s, post_max_size=%s',
                (string) ini_get('upload_max_filesize'),
                (string) ini_get('post_max_size'),
            );

            $message = 'Upload failed.';
            $error = $incoming->getError();
            if ($error === UPLOAD_ERR_INI_SIZE || $error === UPLOAD_ERR_FORM_SIZE) {
                $message = 'Upload failed because the file is too large. ' . $limits;
            } elseif ($error === UPLOAD_ERR_PARTIAL) {
                $message = 'Upload failed because the file was only partially uploaded. Please try again.';
            } elseif ($error === UPLOAD_ERR_NO_FILE) {
                $message = 'No file was uploaded.';
            } elseif ($error === UPLOAD_ERR_NO_TMP_DIR) {
                $message = 'Upload failed because the server is missing a temporary folder.';
            } elseif ($error === UPLOAD_ERR_CANT_WRITE) {
                $message = 'Upload failed because the server could not write the file to disk.';
            } elseif ($error === UPLOAD_ERR_EXTENSION) {
                $message = 'Upload failed because a PHP extension stopped the upload.';
            }

            return response()->json([
                'error' => $message,
                'message' => $message,
            ], 422);
        }

        $request->validate([
            'file' => 'required|file|max:51200',
        ]);

        $file = $request->file('file');
        $fileName = $file->getClientOriginalName();
        $mimeType = $file->getMimeType();

        // Determine type
        $type = 'file';
        if (Str::startsWith($mimeType, 'image/')) {
            $type = 'image';
        } elseif (Str::startsWith($mimeType, 'video/') && $mimeType !== 'video/webm' && !Str::contains($mimeType, 'webm')) {
            $type = 'video';
        } elseif (
            Str::startsWith($mimeType, 'audio/') ||
            $mimeType === 'video/webm' ||
            Str::contains($mimeType, 'webm')
        ) {
            $type = 'voice';
        }

        // Store file
        $disk = (string) config('filesystems.chat_uploads_disk', 'public');
        $path = $file->store('uploads', $disk);
        $url = '/api/uploads/' . $path;

        return response()->json([
            'type' => $type,
            'url' => $url,
            'name' => $fileName,
        ]);
    }

    public function presign(Request $request): JsonResponse
    {
        $disk = (string) config('filesystems.chat_uploads_disk', 'public');
        if ($disk !== 'r2') {
            return response()->json([
                'error' => "R2 is not enabled. Set CHAT_UPLOADS_DISK=r2 in .env and configure R2_BUCKET/R2_ENDPOINT (or AWS_BUCKET/AWS_ENDPOINT). Current: {$disk}.",
            ], 400);
        }

        $validated = $request->validate([
            'fileName' => 'required|string|max:255',
            'contentType' => 'nullable|string|max:255',
            'size' => 'required|integer|min:1|max:52428800',
        ]);

        $originalName = (string) $validated['fileName'];
        $contentType = trim((string) ($validated['contentType'] ?? ''));
        if ($contentType === '') {
            $contentType = 'application/octet-stream';
        }

        $safeName = Str::slug(pathinfo($originalName, PATHINFO_FILENAME));
        $ext = strtolower((string) pathinfo($originalName, PATHINFO_EXTENSION));
        $suffix = $ext !== '' ? ".{$ext}" : '';
        $key = 'uploads/chat/' . now('UTC')->format('Y/m') . '/' . Str::uuid()->toString() . '-' . ($safeName !== '' ? $safeName : 'file') . $suffix;

        $type = 'file';
        if (Str::startsWith($contentType, 'image/')) {
            $type = 'image';
        } elseif (
            Str::startsWith($contentType, 'audio/') ||
            $contentType === 'video/webm' ||
            Str::contains($contentType, 'webm')
        ) {
            $type = 'voice';
        }

        $r2 = (array) config('filesystems.disks.r2', []);
        $bucket = (string) ($r2['bucket'] ?? '');
        if ($bucket === '') {
            return response()->json(['error' => 'R2 bucket not configured'], 500);
        }

        $keyId = (string) ($r2['key'] ?? '');
        $secret = (string) ($r2['secret'] ?? '');
        $endpoint = (string) ($r2['endpoint'] ?? '');
        $region = (string) ($r2['region'] ?? 'auto');
        $usePathStyle = (bool) ($r2['use_path_style_endpoint'] ?? true);
        if ($keyId === '' || $secret === '' || $endpoint === '') {
            return response()->json(['error' => 'R2 credentials or endpoint not configured'], 500);
        }

        $client = new S3Client([
            'version' => 'latest',
            'region' => $region,
            'endpoint' => $endpoint,
            'use_path_style_endpoint' => $usePathStyle,
            'credentials' => [
                'key' => $keyId,
                'secret' => $secret,
            ],
        ]);

        $cmd = $client->getCommand('PutObject', [
            'Bucket' => $bucket,
            'Key' => $key,
            'ContentType' => $contentType,
        ]);

        $presigned = $client->createPresignedRequest($cmd, now('UTC')->addMinutes(15));
        $uploadUrl = (string) $presigned->getUri();

        return response()->json([
            'uploadUrl' => $uploadUrl,
            'method' => 'PUT',
            'headers' => [
                'Content-Type' => $contentType,
            ],
            'url' => '/api/uploads/' . $key,
            'name' => $originalName,
            'type' => $type,
        ]);
    }

    public function show(string $path): Response
    {
        if (Str::contains($path, '..')) {
            abort(404);
        }

        $primaryDisk = (string) config('filesystems.chat_uploads_disk', 'public');
        $candidateDisks = $primaryDisk === 'public' ? ['public'] : [$primaryDisk, 'public'];

        $fs = app(FilesystemManager::class);
        foreach ($candidateDisks as $diskName) {
            try {
                $disk = $fs->disk($diskName);
            } catch (\Throwable) {
                continue;
            }

            try {
                if (!$disk->exists($path)) {
                    continue;
                }
            } catch (\Throwable) {
                continue;
            }

            $ext = Str::lower((string) pathinfo($path, PATHINFO_EXTENSION));
            $mime = match ($ext) {
                'png' => 'image/png',
                'jpg', 'jpeg' => 'image/jpeg',
                'gif' => 'image/gif',
                'webp' => 'image/webp',
                'svg' => 'image/svg+xml',
                'mp4' => 'video/mp4',
                'mov' => 'video/quicktime',
                'webm' => 'audio/webm',
                'mp3' => 'audio/mpeg',
                'wav' => 'audio/wav',
                'ogg' => 'audio/ogg',
                'm4a' => 'audio/mp4',
                default => 'application/octet-stream',
            };

            if ($diskName === 'public') {
                try {
                    $absolutePath = $disk->path($path);
                    return response()->file($absolutePath, [
                        'Content-Type' => $mime,
                        'Cache-Control' => 'public, max-age=31536000',
                    ]);
                } catch (\Throwable) {
                    continue;
                }
            }

            try {
                $stream = $disk->readStream($path);
            } catch (\Throwable) {
                continue;
            }
            if (!is_resource($stream)) {
                continue;
            }

            return response()->stream(function () use ($stream) {
                fpassthru($stream);
                fclose($stream);
            }, 200, [
                'Content-Type' => $mime,
                'Cache-Control' => 'public, max-age=31536000',
            ]);
        }

        abort(404);
    }
}
