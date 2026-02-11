import { useState, useRef, useEffect } from 'react';
import { Play, Pause } from 'lucide-react';
import { cn } from '@/lib/utils';

interface VoiceMessageProps {
    src: string;
    isSender: boolean;
}

export function VoiceMessage({ src, isSender }: VoiceMessageProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const updateTime = () => {
            setCurrentTime(audio.currentTime || 0);
        };

        const handleEnded = () => {
            setIsPlaying(false);
        };

        const handleLoadedMetadata = () => {
            setDuration(audio.duration);
        };

        audio.addEventListener('timeupdate', updateTime);
        audio.addEventListener('ended', handleEnded);
        audio.addEventListener('loadedmetadata', handleLoadedMetadata);

        return () => {
            audio.removeEventListener('timeupdate', updateTime);
            audio.removeEventListener('ended', handleEnded);
            audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        };
    }, []);

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        audio.pause();
        audio.currentTime = 0;
        setIsPlaying(false);
        setCurrentTime(0);
        setDuration(0);
    }, [src]);

    const togglePlay = async () => {
        if (!audioRef.current) return;
        try {
            if (audioRef.current.paused) {
                await audioRef.current.play();
                setIsPlaying(true);
            } else {
                audioRef.current.pause();
                setIsPlaying(false);
            }
        } catch {
            setIsPlaying(false);
        }
    };

    const formatTime = (time: number) => {
        if (isNaN(time)) return '0:00';
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    return (
        <div
            className={cn(
                'flex items-center gap-3 rounded-2xl p-3 pr-4 min-w-[200px]',
                isSender
                    ? 'bg-indigo-600/10 dark:bg-indigo-400/10'
                    : 'bg-slate-100 dark:bg-slate-800',
            )}
        >
            <audio ref={audioRef} src={src} className="hidden" />

            <button
                onClick={togglePlay}
                className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full transition-colors',
                    isSender
                        ? 'bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600',
                )}
            >
                {isPlaying ? (
                    <Pause className="h-4 w-4" />
                ) : (
                    <Play className="h-4 w-4 ml-0.5" />
                )}
            </button>

            <div className="flex flex-1 flex-col gap-1.5">
                {/* Fake Waveform */}
                <div className="flex items-center gap-0.5 h-4">
                    {[...Array(20)].map((_, i) => (
                        <div
                            key={i}
                            className={cn(
                                'w-1 rounded-full transition-all duration-300',
                                isSender
                                    ? 'bg-indigo-500/50 dark:bg-indigo-400/50'
                                    : 'bg-slate-400/50 dark:bg-slate-500/50',
                                isPlaying ? 'animate-pulse' : '',
                            )}
                            style={{
                                height: isPlaying
                                    ? `${Math.max(20, Math.random() * 100)}%`
                                    : `${30 + Math.sin(i) * 20}%`,
                            }}
                        />
                    ))}
                </div>

                <div
                    className={cn(
                        'text-[10px] font-medium',
                        isSender
                            ? 'text-indigo-600/80 dark:text-indigo-300/80'
                            : 'text-slate-500 dark:text-slate-400',
                    )}
                >
                    {formatTime(currentTime)} / {formatTime(duration)}
                </div>
            </div>
        </div>
    );
}
