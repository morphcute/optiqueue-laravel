import type { RefObject } from 'react';
import { useEffect } from 'react';
import type { Video } from '@/types/display';

type Props = {
    videoRef: RefObject<HTMLVideoElement>;
    videos: Video[];
    currentVideoIndex: number;
    setCurrentVideoIndex: (idx: number) => void;
    videoVolume: number;
    playbackMode: 'loop' | 'select';
    syncKey?: string | number;
};

export function useVideoPlayer({
    videoRef,
    videos,
    currentVideoIndex,
    setCurrentVideoIndex,
    videoVolume,
    playbackMode,
    syncKey,
}: Props) {
    useEffect(() => {
        const el = videoRef.current;
        if (!el) return;

        el.volume = Math.max(0, Math.min(1, (videoVolume ?? 70) / 100));
    }, [videoRef, videoVolume, syncKey]);

    useEffect(() => {
        const el = videoRef.current;
        if (!el) return;

        const current = videos[currentVideoIndex];
        if (!current?.url) {
            el.removeAttribute('src');
            el.load();
            return;
        }

        el.loop = videos.length <= 1;

        const nextUrl = current.url;
        const currentUrl = el.currentSrc || el.getAttribute('src') || '';
        const shouldReload = !currentUrl || currentUrl !== nextUrl;
        if (shouldReload) {
            el.src = nextUrl;
            el.load();
        }

        const play = async () => {
            try {
                await el.play();
            } catch {
                return;
            }
        };
        play();

        const onEnded = () => {
            if (videos.length <= 1) return;
            if (playbackMode !== 'loop') return;
            setCurrentVideoIndex((currentVideoIndex + 1) % videos.length);
        };

        el.addEventListener('ended', onEnded);
        return () => {
            el.removeEventListener('ended', onEnded);
        };
    }, [
        videoRef,
        videos,
        currentVideoIndex,
        setCurrentVideoIndex,
        playbackMode,
        syncKey,
    ]);
}
