import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { useState, type FormEvent } from 'react';
import { Upload, X } from 'lucide-react';

export default function VideoNew() {
    const [title, setTitle] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [loop, setLoop] = useState(false);
    const [progress, setProgress] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [uploadStage, setUploadStage] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);

        if (!title.trim()) {
            setError('Please enter a video title');
            return;
        }

        if (!file) {
            setError('Please select a video file');
            return;
        }

        const validTypes = [
            'video/mp4',
            'video/webm',
            'video/quicktime',
            'video/mpeg',
        ];
        if (!validTypes.includes(file.type)) {
            setError('Invalid format. Allowed: MP4, WebM, MOV, MPEG');
            return;
        }

        const maxSize = 100 * 1024 * 1024;
        if (file.size > maxSize) {
            setError(
                `File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Max 100MB.`,
            );
            return;
        }

        setUploading(true);
        setProgress(0);

        try {
            setUploadStage('Getting upload signature...');
            setProgress(10);

            const signatureRes = await axios.post('/api/videos/upload-signature');
            const { signature, timestamp, cloudName, apiKey, folder } =
                signatureRes.data || {};

            if (!signature || !timestamp || !cloudName || !apiKey || !folder) {
                throw new Error('Upload signature is not available');
            }

            setUploadStage('Uploading to Cloudinary...');
            setProgress(20);

            const formData = new FormData();
            formData.append('file', file);
            formData.append('signature', signature);
            formData.append('timestamp', String(timestamp));
            formData.append('api_key', apiKey);
            formData.append('folder', folder);

            const uploadResult = await new Promise<any>((resolve, reject) => {
                const xhr = new XMLHttpRequest();

                xhr.upload.onprogress = (event) => {
                    if (event.lengthComputable) {
                        const uploadPercent =
                            Math.round((event.loaded / event.total) * 60) +
                            20;
                        setProgress(uploadPercent);
                    }
                };

                xhr.onload = () => {
                    if (xhr.status === 200) {
                        try {
                            resolve(JSON.parse(xhr.responseText));
                        } catch {
                            reject(new Error('Invalid response from Cloudinary'));
                        }
                        return;
                    }

                    try {
                        const errorData = JSON.parse(xhr.responseText);
                        reject(
                            new Error(
                                errorData?.error?.message || 'Upload failed',
                            ),
                        );
                    } catch {
                        reject(new Error('Upload failed'));
                    }
                };

                xhr.onerror = () =>
                    reject(new Error('Network error during upload'));
                xhr.ontimeout = () => reject(new Error('Upload timed out'));

                xhr.timeout = 600000;
                xhr.open(
                    'POST',
                    `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
                );
                xhr.send(formData);
            });

            setProgress(80);
            setUploadStage('Saving video details...');

            const secureUrl = uploadResult?.secure_url;
            if (!secureUrl) {
                throw new Error('Upload did not return a secure URL');
            }

            await axios.post('/api/videos/save', {
                title: title.trim(),
                url: secureUrl,
                loop,
            });

            setProgress(100);
            setUploadStage('Complete!');
            setSuccess('Video uploaded successfully');
            window.setTimeout(
                () => router.visit('/video-advertisement/list'),
                1200,
            );
        } catch (err: any) {
            setError(err?.response?.data?.message ?? err?.message ?? 'Upload failed');
        } finally {
            setUploading(false);
            window.setTimeout(() => {
                setProgress(0);
                setUploadStage('');
            }, 0);
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="New Video" />
            <div className="mx-auto w-full max-w-3xl px-3 py-4 sm:px-4 sm:py-6 lg:px-6 lg:py-8">
                <div className="mb-6 sm:mb-8">
                    <h1 className="text-2xl font-bold text-foreground sm:text-3xl lg:text-4xl">
                        Add Video
                    </h1>
                    <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
                        Upload a new video advertisement for your queue system
                    </p>
                </div>

                {error && (
                    <div className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
                        {error}
                    </div>
                )}
                {success && (
                    <div className="mb-4 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-600 dark:text-emerald-400">
                        {success}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm sm:shadow-md">
                        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
                            <div>
                                <h2 className="mb-4 border-b border-border pb-3 text-base font-semibold text-foreground sm:text-lg">
                                    Video Information
                                </h2>

                                <div className="space-y-5">
                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-foreground">
                                            Video Title{' '}
                                            <span className="text-destructive">
                                                *
                                            </span>
                                        </label>
                                        <input
                                            type="text"
                                            value={title}
                                            onChange={(e) =>
                                                setTitle(e.target.value)
                                            }
                                            className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring sm:px-4 sm:text-base"
                                            placeholder="e.g., Welcome Video"
                                            required
                                            disabled={uploading}
                                            maxLength={100}
                                        />
                                        <p className="mt-2 text-xs text-muted-foreground">
                                            Give your video a descriptive name
                                            (max 100 characters)
                                        </p>
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-foreground">
                                            Video File{' '}
                                            <span className="text-destructive">
                                                *
                                            </span>
                                        </label>
                                        <input
                                            type="file"
                                            accept="video/mp4,video/webm,video/quicktime,video/mpeg,.mp4,.webm,.mov,.mpeg"
                                            onChange={(e) =>
                                                setFile(
                                                    e.target.files?.[0] || null,
                                                )
                                            }
                                            className="w-full cursor-pointer rounded-lg border border-input bg-background px-3 py-2.5 text-xs text-foreground transition-colors file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-2 file:text-xs file:font-medium file:text-primary-foreground hover:file:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring sm:px-4 sm:text-sm sm:file:text-sm"
                                            required
                                            disabled={uploading}
                                        />
                                        {file ? (
                                            <div className="mt-3 rounded-lg border border-secondary bg-secondary/50 p-3">
                                                <p className="mb-1 text-xs font-medium text-foreground sm:text-sm">
                                                    ✓ {file.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    Size:{' '}
                                                    {(
                                                        file.size /
                                                        1024 /
                                                        1024
                                                    ).toFixed(2)}{' '}
                                                    MB
                                                </p>
                                                {file.size >
                                                    100 * 1024 * 1024 && (
                                                    <p className="mt-1 text-xs text-destructive">
                                                        ⚠️ File exceeds 100MB
                                                        limit
                                                    </p>
                                                )}
                                            </div>
                                        ) : (
                                            <p className="mt-2 text-xs text-muted-foreground">
                                                Supported: MP4, WebM, MOV, MPEG
                                                (Max 100MB)
                                            </p>
                                        )}
                                    </div>

                                    <div className="pt-2">
                                        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-secondary/50">
                                            <input
                                                type="checkbox"
                                                checked={loop}
                                                onChange={() => setLoop(!loop)}
                                                className="h-4 w-4 cursor-pointer rounded border-input accent-primary"
                                                disabled={uploading}
                                            />
                                            <span className="text-sm font-medium text-foreground">
                                                Loop video continuously
                                            </span>
                                        </label>
                                        <p className="mt-2 ml-0.5 text-xs text-muted-foreground">
                                            When enabled, the video will restart
                                            automatically after it ends
                                        </p>
                                    </div>

                                    {uploading && (
                                        <div className="space-y-3 border-t border-border pt-4">
                                            <div className="space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-foreground">
                                                        {uploadStage ||
                                                            'Processing...'}
                                                    </span>
                                                    <span className="text-sm font-semibold text-primary">
                                                        {progress}%
                                                    </span>
                                                </div>
                                                <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                                                    <div
                                                        className="h-full bg-gradient-to-r from-primary to-primary/80 transition-all duration-300 ease-out"
                                                        style={{
                                                            width: `${progress}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                            <p className="text-center text-xs text-muted-foreground">
                                                {progress < 100
                                                    ? "Please don't close this page during upload"
                                                    : 'Almost done! Finalizing your video...'}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col-reverse gap-3 border-t border-border bg-muted/30 px-4 py-4 sm:flex-row sm:justify-end sm:gap-4 sm:px-6 sm:py-5 lg:px-8">
                            <button
                                type="button"
                                onClick={() =>
                                    router.visit('/video-advertisement/list')
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-muted px-4 py-2.5 text-sm font-medium text-foreground transition-all hover:bg-muted/80 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:text-base"
                                disabled={uploading}
                            >
                                <X className="h-4 w-4" />
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={
                                    uploading ||
                                    !title.trim() ||
                                    !file ||
                                    (file && file.size > 100 * 1024 * 1024)
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:text-base"
                            >
                                <Upload className="h-4 w-4" />
                                {uploading
                                    ? `Uploading (${progress}%)`
                                    : 'Upload Video'}
                            </button>
                        </div>
                    </div>
                </form>

                <div className="mt-6 rounded-lg border border-blue-200/50 bg-blue-50/50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20 sm:mt-8">
                    <p className="text-xs text-foreground sm:text-sm">
                        <span className="font-semibold">☁️ Direct Upload:</span>{' '}
                        Your videos upload directly to Cloudinary for optimal
                        performance. Large files (up to 100MB) are fully
                        supported with no server limitations.
                    </p>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
