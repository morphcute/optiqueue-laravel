import type { RefObject } from 'react';
import type { Video } from '@/types/display';

type Props = {
    videoRef: RefObject<HTMLVideoElement>;
    videos: Video[];
    currentVideoIndex: number;
    variant?: 'default' | 'purple' | 'maroon';
};

export default function VideoPlayer({
    videoRef,
    videos,
    currentVideoIndex,
    variant = 'default',
}: Props) {
    const containerStyles = {
        default: 'rounded-xl border border-border bg-black shadow-xl',
        purple: 'rounded-2xl border border-purple-500 bg-black shadow-2xl',
        maroon: 'rounded-[12px] border-[8px] border-[#800000] bg-black',
    } as const;

    return (
        <div
            className={`relative flex-1 overflow-hidden ${containerStyles[variant]}`}
        >
            <video
                ref={videoRef}
                className="h-full w-full bg-black object-contain"
            />
            {videos.length > 1 && (
                <div className="absolute bottom-2 right-2 rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-white">
                    {currentVideoIndex + 1} / {videos.length}
                </div>
            )}
        </div>
    );
}
