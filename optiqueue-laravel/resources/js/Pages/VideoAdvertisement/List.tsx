import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatManilaTime } from '@/lib/time';
import { Head, Link, router } from '@inertiajs/react';
import axios from 'axios';
import {
    Edit2,
    Play,
    Plus,
    Radio,
    RefreshCw,
    ToggleRight,
    Trash2,
    Volume2,
    VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type Video = {
    id: number;
    title: string;
    url: string;
    isLoop: number;
    isSelected: number;
};

export default function VideoList() {
    const [videos, setVideos] = useState<Video[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [lastUpdated, setLastUpdated] = useState('');
    const [mode, setMode] = useState<'loop' | 'select'>('select');
    const [loading, setLoading] = useState(false);
    const [videoVolume, setVideoVolume] = useState(70);
    const channelRef = useRef<BroadcastChannel | null>(null);
    const previousVolumeRef = useRef<number>(70);

    useEffect(() => {
        try {
            channelRef.current = new BroadcastChannel('video-volume');
        } catch {
            channelRef.current = null;
        }
        return () => {
            if (channelRef.current) channelRef.current.close();
        };
    }, []);

    useEffect(() => {
        const savedVolume = localStorage.getItem('videoVolume');
        const savedMode = localStorage.getItem('playbackMode');
        if (savedVolume) setVideoVolume(parseInt(savedVolume));
        if (savedMode === 'loop' || savedMode === 'select') setMode(savedMode);
    }, []);

    const fetchVideos = async () => {
        setError(null);
        try {
            setLoading(true);
            const res = await axios.get('/api/videos', {
                headers: { 'Cache-Control': 'no-store' },
            });
            setVideos(res.data?.videos || []);
            if (typeof res.data?.volume === 'number') {
                setVideoVolume(res.data.volume);
                localStorage.setItem('videoVolume', String(res.data.volume));
                previousVolumeRef.current = res.data.volume || 70;
            }
            setLastUpdated(formatManilaTime(new Date()));
        } catch (e: any) {
            setError(e?.response?.data?.error ?? e?.message ?? 'Failed to fetch videos');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchVideos();
    }, []);

    const handleVolumeChange = async (newVolume: number) => {
        setVideoVolume(newVolume);
        localStorage.setItem('videoVolume', newVolume.toString());
        if (newVolume !== 0) previousVolumeRef.current = newVolume;

        if (channelRef.current) {
            try {
                channelRef.current.postMessage({
                    type: 'VOLUME_CHANGE',
                    volume: newVolume,
                });
            } catch {
            }
        }

        try {
            await axios.post('/api/videos/volume', { volume: newVolume });
        } catch {
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm('Are you sure you want to delete this video?')) return;

        setError(null);
        try {
            setLoading(true);
            await axios.delete('/api/videos', { data: { id } });
            await fetchVideos();
        } catch (e: any) {
            setError(e?.response?.data?.error ?? e?.message ?? 'Failed to delete video');
        } finally {
            setLoading(false);
        }
    };

    const handleSelectVideo = async (id: number) => {
        setError(null);
        try {
            setLoading(true);
            const res = await axios.get('/api/videos/select', { params: { id } });
            if (res.data?.success) {
                await fetchVideos();
            } else {
                setError(res.data?.error ?? 'Failed to select video');
            }
        } catch (e: any) {
            setError(e?.response?.data?.error ?? e?.message ?? 'Failed to select video');
        } finally {
            setLoading(false);
        }
    };

    const handleToggleLoop = async (id: number, currentLoop: number) => {
        setError(null);
        try {
            setLoading(true);
            await axios.put('/api/videos', { id, loop: !currentLoop });
            await fetchVideos();
        } catch (e: any) {
            setError(e?.response?.data?.error ?? e?.message ?? 'Failed to update video');
        } finally {
            setLoading(false);
        }
    };

    const handleModeChange = (newMode: 'loop' | 'select') => {
        setMode(newMode);
        localStorage.setItem('playbackMode', newMode);
        if (channelRef.current) {
            try {
                channelRef.current.postMessage({ type: 'MODE_CHANGE', mode: newMode });
            } catch {
            }
        }
    };

    const resyncDisplays = () => {
        const ch = channelRef.current;
        if (!ch) return;
        try {
            ch.postMessage({ type: 'MODE_CHANGE', mode });
        } catch {
        }
        try {
            ch.postMessage({ type: 'VOLUME_CHANGE', volume: videoVolume });
        } catch {
        }
    };

    const selectedVideo = videos.find((v) => v.isSelected);
    const loopVideos = videos.filter((v) => v.isLoop);

    return (
        <AuthenticatedLayout>
            <Head title="Video Advertisements" />
            <div className="w-full space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground sm:text-3xl lg:text-4xl">
                            Video Advertisements
                        </h1>
                        <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
                            Manage and control videos across all displays • Last Updated:{' '}
                            <span className="font-medium">
                                {lastUpdated || '—'}
                            </span>
                        </p>
                    </div>

                    <div className="flex gap-2">
                        <button
                            onClick={fetchVideos}
                            disabled={loading}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-secondary px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 disabled:opacity-50 sm:text-base"
                            type="button"
                        >
                            <RefreshCw className="h-4 w-4" />
                            Refresh
                        </button>
                        <button
                            onClick={() => router.visit('/video-advertisement/new')}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 sm:px-5 sm:text-base"
                            type="button"
                        >
                            <Plus className="h-4 w-4" />
                            Add Video
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
                        {error}
                    </div>
                )}

                {videos.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-lg border border-border bg-card p-3 sm:p-4">
                            <p className="mb-1 text-xs text-muted-foreground">
                                Total Videos
                            </p>
                            <p className="text-xl font-bold text-foreground sm:text-2xl">
                                {videos.length}
                            </p>
                        </div>
                        <div className="rounded-lg border border-border bg-card p-3 sm:p-4">
                            <p className="mb-1 text-xs text-muted-foreground">
                                Currently Playing
                            </p>
                            <p className="truncate text-sm font-semibold text-foreground sm:text-base">
                                {mode === 'select'
                                    ? selectedVideo?.title || 'None'
                                    : loopVideos.length > 0
                                      ? `${loopVideos.length} videos`
                                      : 'None'}
                            </p>
                        </div>
                        {mode === 'loop' && (
                            <div className="rounded-lg border border-border bg-card p-3 sm:p-4">
                                <p className="mb-1 text-xs text-muted-foreground">
                                    In Loop Playlist
                                </p>
                                <p className="text-xl font-bold text-foreground sm:text-2xl">
                                    {loopVideos.length}
                                </p>
                            </div>
                        )}
                        <div className="rounded-lg border border-border bg-card p-3 sm:p-4">
                            <p className="mb-1 text-xs text-muted-foreground">
                                Volume Level
                            </p>
                            <p className="text-xl font-bold text-foreground sm:text-2xl">
                                {videoVolume}%
                            </p>
                        </div>
                    </div>
                )}

                <div className="rounded-lg border border-border bg-card shadow-sm">
                    <div className="p-4 sm:p-6">
                        <h2 className="mb-4 flex items-center gap-2 border-b border-border pb-3 text-base font-semibold text-foreground sm:text-lg">
                            <Volume2 className="h-5 w-5 text-primary" />
                            Volume Control
                        </h2>

                        <div className="space-y-4">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3">
                                        {videoVolume === 0 ? (
                                            <VolumeX className="h-5 w-5 text-destructive" />
                                        ) : (
                                            <Volume2 className="h-5 w-5 text-primary" />
                                        )}
                                        <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            value={videoVolume}
                                            onChange={(e) =>
                                                handleVolumeChange(
                                                    parseInt(e.target.value),
                                                )
                                            }
                                            disabled={loading}
                                            className="h-2.5 flex-1 cursor-pointer appearance-none rounded-lg bg-secondary accent-primary"
                                        />
                                        <span className="min-w-12 text-right text-sm font-bold text-foreground sm:text-base">
                                            {videoVolume}%
                                        </span>
                                    </div>
                                </div>

                                <button
                                    onClick={() =>
                                        handleVolumeChange(
                                            videoVolume === 0
                                                ? previousVolumeRef.current ||
                                                      70
                                                : 0,
                                        )
                                    }
                                    disabled={loading}
                                    className={`rounded-lg px-4 py-2.5 text-sm font-medium shadow-sm transition-all disabled:opacity-50 sm:text-base ${
                                        videoVolume === 0
                                            ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90'
                                            : 'bg-primary text-primary-foreground hover:bg-primary/90'
                                    }`}
                                    type="button"
                                >
                                    {videoVolume === 0 ? 'Unmute' : 'Mute'}
                                </button>
                            </div>

                            <p className="text-xs text-muted-foreground">
                                Adjust video volume (0–100%). Changes sync
                                instantly to all displays.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="rounded-lg border border-border bg-card shadow-sm">
                    <div className="p-4 sm:p-6">
                        <h2 className="mb-4 flex items-center gap-2 border-b border-border pb-3 text-base font-semibold text-foreground sm:text-lg">
                            {mode === 'select' ? (
                                <Radio className="h-5 w-5 text-primary" />
                            ) : (
                                <ToggleRight className="h-5 w-5 text-primary" />
                            )}
                            Playback Mode
                        </h2>

                        <div className="mb-3 flex justify-end">
                            <button
                                onClick={resyncDisplays}
                                disabled={loading}
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 disabled:opacity-50"
                                type="button"
                            >
                                <RefreshCw className="h-4 w-4" />
                                Resync Displays
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            {[
                                {
                                    value: 'select',
                                    icon: <Radio className="h-4 w-4" />,
                                    label: 'Single Video',
                                    desc: 'Play one video',
                                },
                                {
                                    value: 'loop',
                                    icon: (
                                        <ToggleRight className="h-4 w-4" />
                                    ),
                                    label: 'Loop Playlist',
                                    desc: 'Play multiple in sequence',
                                },
                            ].map((m) => (
                                <button
                                    key={m.value}
                                    onClick={() =>
                                        handleModeChange(
                                            m.value as 'loop' | 'select',
                                        )
                                    }
                                    disabled={loading}
                                    className={`flex items-start gap-2 rounded-lg border-2 p-3 text-left transition-all disabled:opacity-50 ${
                                        mode === m.value
                                            ? 'border-primary bg-primary/10'
                                            : 'border-border hover:border-primary/50'
                                    }`}
                                    type="button"
                                >
                                    <span className="mt-1 text-primary">
                                        {m.icon}
                                    </span>
                                    <div>
                                        <p className="text-sm font-semibold text-foreground">
                                            {m.label}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {m.desc}
                                        </p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
                    <div className="border-b border-border p-4 sm:p-6">
                        <h2 className="text-base font-semibold text-foreground sm:text-lg">
                            Video Library
                        </h2>
                        <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
                            {videos.length === 0
                                ? 'No videos uploaded yet'
                                : `${videos.length} video${videos.length !== 1 ? 's' : ''} available`}
                        </p>
                    </div>

                    {videos.length === 0 ? (
                        <div className="p-8 text-center sm:p-12">
                            <div className="mb-4 flex justify-center">
                                <Play className="h-12 w-12 text-muted-foreground/30" />
                            </div>
                            <h3 className="mb-2 text-lg font-semibold text-foreground">
                                No Videos Yet
                            </h3>
                            <p className="mb-6 text-sm text-muted-foreground">
                                Upload your first video to get started
                            </p>
                            <button
                                onClick={() =>
                                    router.visit('/video-advertisement/new')
                                }
                                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                                type="button"
                            >
                                <Plus className="h-4 w-4" />
                                Upload Video
                            </button>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="sticky top-0 border-b border-border bg-muted/30">
                                    <tr>
                                        <th className="px-4 py-3 text-left font-semibold text-foreground sm:px-6">
                                            Title
                                        </th>
                                        <th className="px-4 py-3 text-left font-semibold text-foreground sm:px-6">
                                            Preview
                                        </th>
                                        <th className="px-4 py-3 text-center font-semibold text-foreground sm:px-6">
                                            {mode === 'select' ? 'Select' : 'Loop'}
                                        </th>
                                        <th className="px-4 py-3 text-right font-semibold text-foreground sm:px-6">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {videos.map((v) => (
                                        <tr
                                            key={v.id}
                                            className={`transition-colors hover:bg-muted/50 ${
                                                mode === 'select' && v.isSelected
                                                    ? 'bg-primary/5'
                                                    : ''
                                            } ${
                                                mode === 'loop' && v.isLoop
                                                    ? 'bg-blue-50 dark:bg-blue-950/20'
                                                    : ''
                                            }`}
                                        >
                                            <td className="px-4 py-4 sm:px-6">
                                                <div>
                                                    <p className="font-semibold text-foreground">
                                                        {v.title}
                                                    </p>
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        ID: {v.id}
                                                    </p>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 sm:px-6">
                                                <video
                                                    src={v.url}
                                                    controls
                                                    className="h-auto w-32 rounded-lg border border-border bg-black shadow-sm sm:w-40"
                                                />
                                            </td>
                                            <td className="px-4 py-4 text-center sm:px-6">
                                                {mode === 'select' ? (
                                                    <button
                                                        onClick={() =>
                                                            handleSelectVideo(
                                                                v.id,
                                                            )
                                                        }
                                                        disabled={loading}
                                                        className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 transition-all disabled:opacity-50 ${
                                                            v.isSelected
                                                                ? 'border-primary bg-primary'
                                                                : 'border-input hover:border-primary'
                                                        }`}
                                                        type="button"
                                                    >
                                                        {v.isSelected ? (
                                                            <div className="h-2 w-2 rounded-full bg-white" />
                                                        ) : null}
                                                    </button>
                                                ) : (
                                                    <button
                                                        onClick={() =>
                                                            handleToggleLoop(
                                                                v.id,
                                                                v.isLoop,
                                                            )
                                                        }
                                                        disabled={loading}
                                                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
                                                            v.isLoop
                                                                ? 'bg-primary'
                                                                : 'bg-muted'
                                                        }`}
                                                        type="button"
                                                    >
                                                        <span
                                                            className={`inline-block h-4 w-4 transform rounded-full bg-background shadow transition-transform ${
                                                                v.isLoop
                                                                    ? 'translate-x-6'
                                                                    : 'translate-x-1'
                                                            }`}
                                                        />
                                                    </button>
                                                )}
                                            </td>
                                            <td className="px-4 py-4 text-right sm:px-6">
                                                <div className="flex justify-end gap-2">
                                                    <Link
                                                        href={`/video-advertisement/edit/${v.id}`}
                                                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50 sm:text-sm"
                                                    >
                                                        <Edit2 className="h-3.5 w-3.5" />
                                                        Edit
                                                    </Link>
                                                    <button
                                                        onClick={() =>
                                                            handleDelete(v.id)
                                                        }
                                                        disabled={loading}
                                                        className="inline-flex items-center gap-1.5 rounded-lg bg-destructive px-3 py-2 text-xs font-medium text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:opacity-50 sm:text-sm"
                                                        type="button"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                        Delete
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {videos.length > 0 && (
                    <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20 sm:p-6">
                        <h3 className="mb-3 flex items-center gap-2 font-semibold text-foreground">
                            <span>💡</span>
                            Tips
                        </h3>
                        <ul className="space-y-2 text-xs text-foreground/80 sm:text-sm">
                            <li>
                                • Use <strong>Select Mode</strong> to display a
                                single video
                            </li>
                            <li>
                                • Use <strong>Loop Mode</strong> to create a
                                playlist that repeats automatically
                            </li>
                            <li>
                                • Toggle videos ON/OFF in loop mode to build
                                your playlist
                            </li>
                            <li>
                                • Adjust <strong>Volume</strong> to control
                                video audio levels
                            </li>
                            <li>
                                • All changes <strong>sync instantly</strong>{' '}
                                to all connected displays
                            </li>
                        </ul>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
