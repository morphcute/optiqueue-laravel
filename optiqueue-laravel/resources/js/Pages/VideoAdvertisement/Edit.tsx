import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { ArrowLeft, Loader, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';

type Props = { id: string };

type Video = {
    id: number;
    title: string;
    url: string;
    isLoop: number;
    isSelected: number;
};

export default function VideoEdit({ id }: Props) {
    const [video, setVideo] = useState<Video | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);

    useEffect(() => {
        const run = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await axios.get(`/api/videos/${id}`);
                setVideo(res.data?.video ?? null);
            } catch (e: any) {
                setError(
                    e?.response?.data?.error ??
                        e?.message ??
                        'Failed to load video',
                );
                setVideo(null);
            } finally {
                setLoading(false);
            }
        };
        if (id) run();
    }, [id]);

    const handleVideoChange = (updates: Partial<Video>) => {
        setVideo((prev) => (prev ? { ...prev, ...updates } : prev));
        setHasChanges(true);
    };

    const save = async () => {
        if (!video) return;
        if (!video.title.trim()) {
            setError('Please enter a video title');
            return;
        }
        setSaving(true);
        setError(null);
        try {
            await axios.put(`/api/videos/${video.id}`, {
                title: video.title,
                loop: video.isLoop === 1,
                selected: video.isSelected === 1,
            });
            router.visit('/video-advertisement/list');
        } catch (e: any) {
            setError(
                e?.response?.data?.error ?? e?.message ?? 'Failed to update',
            );
        } finally {
            setSaving(false);
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="Edit Video" />
            {loading ? (
                <div className="flex min-h-[50vh] w-full items-center justify-center">
                    <div className="text-center">
                        <Loader className="mx-auto mb-3 h-8 w-8 animate-spin text-primary" />
                        <p className="text-sm text-muted-foreground">
                            Loading video...
                        </p>
                    </div>
                </div>
            ) : !video ? (
                <div className="mx-auto w-full max-w-3xl px-3 py-8 sm:px-4 lg:px-6">
                    <div className="rounded-lg border border-border bg-card p-8 text-center">
                        <h2 className="mb-2 text-lg font-semibold text-foreground">
                            Video Not Found
                        </h2>
                        <p className="mb-6 text-sm text-muted-foreground">
                            The video you're looking for doesn't exist or has
                            been deleted.
                        </p>
                        <button
                            onClick={() =>
                                router.visit('/video-advertisement/list')
                            }
                            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                            type="button"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Back to Videos
                        </button>
                    </div>
                </div>
            ) : (
                <div className="mx-auto w-full max-w-3xl px-3 py-4 sm:px-4 sm:py-6 lg:px-6 lg:py-8">
                    <div className="mb-6 flex items-start gap-3 sm:mb-8">
                        <button
                            onClick={() =>
                                router.visit('/video-advertisement/list')
                            }
                            className="mt-1 rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            title="Go back"
                            type="button"
                        >
                            <ArrowLeft className="h-5 w-5" />
                        </button>
                        <div className="flex-1">
                            <h1 className="text-2xl font-bold text-foreground sm:text-3xl lg:text-4xl">
                                Edit Video
                            </h1>
                            <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
                                Update video settings and information
                            </p>
                        </div>
                    </div>

                    {error && (
                        <div className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
                            {error}
                        </div>
                    )}

                    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
                        <div className="border-b border-border p-4 sm:p-6 lg:p-8">
                            <h2 className="mb-4 text-base font-semibold text-foreground sm:text-lg">
                                Video Preview
                            </h2>
                            <div className="overflow-hidden rounded-lg border border-border bg-black shadow-sm">
                                <div className="aspect-video">
                                    <video
                                        src={video.url}
                                        controls
                                        className="h-full w-full object-contain"
                                    />
                                </div>
                            </div>
                            <p className="mt-3 text-xs text-muted-foreground sm:text-sm">
                                Video URL:{' '}
                                <span className="break-all font-mono">
                                    {video.url}
                                </span>
                            </p>
                        </div>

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
                                            value={video.title || ''}
                                            onChange={(e) =>
                                                handleVideoChange({
                                                    title: e.target.value,
                                                })
                                            }
                                            className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ring sm:text-base"
                                            placeholder="Enter video title"
                                        />
                                        <p className="mt-2 text-xs text-muted-foreground">
                                            A descriptive name for this video
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 rounded-lg border border-border bg-muted/30 p-3 sm:p-4">
                                        <div>
                                            <p className="text-xs font-semibold uppercase text-muted-foreground">
                                                Video ID
                                            </p>
                                            <p className="mt-1 font-mono text-sm text-foreground sm:text-base">
                                                {video.id}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold uppercase text-muted-foreground">
                                                Status
                                            </p>
                                            <p className="mt-1 text-sm font-medium text-foreground sm:text-base">
                                                {video.isSelected
                                                    ? 'Selected'
                                                    : 'Inactive'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h2 className="mb-4 border-b border-border pb-3 text-base font-semibold text-foreground sm:text-lg">
                                    Playback Settings
                                </h2>

                                <div className="space-y-4">
                                    <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-muted/30 sm:p-4">
                                        <input
                                            type="checkbox"
                                            checked={video.isLoop === 1}
                                            onChange={(e) =>
                                                handleVideoChange({
                                                    isLoop: e.target.checked
                                                        ? 1
                                                        : 0,
                                                })
                                            }
                                            className="h-4 w-4 cursor-pointer rounded border-input accent-primary"
                                        />
                                        <div className="flex-1">
                                            <p className="text-sm font-medium text-foreground">
                                                Enable Loop Mode
                                            </p>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Video will automatically restart
                                                when it ends
                                            </p>
                                        </div>
                                        {video.isLoop === 1 && (
                                            <span className="inline-block rounded bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                                                Enabled
                                            </span>
                                        )}
                                    </label>

                                    <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-muted/30 sm:p-4">
                                        <input
                                            type="checkbox"
                                            checked={video.isSelected === 1}
                                            onChange={(e) =>
                                                handleVideoChange({
                                                    isSelected: e.target.checked
                                                        ? 1
                                                        : 0,
                                                })
                                            }
                                            className="h-4 w-4 cursor-pointer rounded border-input accent-primary"
                                        />
                                        <div className="flex-1">
                                            <p className="text-sm font-medium text-foreground">
                                                Set as Primary Video
                                            </p>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                This video will be displayed on
                                                the queue screen
                                            </p>
                                        </div>
                                        {video.isSelected === 1 && (
                                            <span className="inline-block rounded bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">
                                                Selected
                                            </span>
                                        )}
                                    </label>
                                </div>
                            </div>

                            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-900/50 dark:bg-blue-950/20 sm:p-4">
                                <p className="text-xs text-foreground sm:text-sm">
                                    <span className="font-semibold">💡 Tip:</span>{' '}
                                    Use "Enable Loop Mode" for videos that should
                                    play on repeat, and "Set as Primary Video"
                                    for the main display video.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col-reverse gap-3 border-t border-border bg-muted/30 px-4 py-4 sm:flex-row sm:justify-end sm:gap-4 sm:px-6 sm:py-5 lg:px-8">
                            <button
                                type="button"
                                onClick={() =>
                                    router.visit('/video-advertisement/list')
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-muted px-4 py-2.5 text-sm font-medium text-foreground transition-all hover:bg-muted/80 active:scale-95 disabled:opacity-50 sm:px-5 sm:text-base"
                                disabled={saving}
                            >
                                <X className="h-4 w-4" />
                                Cancel
                            </button>
                            <button
                                onClick={save}
                                disabled={saving || !hasChanges}
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:text-base"
                                type="button"
                            >
                                <Save className="h-4 w-4" />
                                {saving ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
