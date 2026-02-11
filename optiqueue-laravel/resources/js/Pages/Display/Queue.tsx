import { Head } from '@inertiajs/react';
import Design1Layout from '@/Components/Display/layouts/Design1Layout';
import Design2Layout from '@/Components/Display/layouts/Design2Layout';
import Design3Layout from '@/Components/Display/layouts/Design3Layout';
import Design4Layout from '@/Components/Display/layouts/Design4Layout';
import { useQueueDisplay } from '@/hooks/useQueueDisplay';
import { useWeather } from '@/hooks/useWeather';
import { useVoiceAnnouncement } from '@/hooks/useVoiceAnnouncement';
import { useVideoPlayer } from '@/hooks/useVideoPlayer';
import { useRef, useState, useEffect } from 'react';
import axios from 'axios';

type LoginSettings = {
    appName?: string;
    logoUrl?: string;
    bannerUrl?: string;
    faviconUrl?: string;
    footerText?: string;
};

export default function DisplayQueue() {
    const videoRef = useRef<HTMLVideoElement>(null);
    const audioRef = useRef<HTMLAudioElement>(null);
    const [branding, setBranding] = useState<LoginSettings>({});
    const [layoutKey, setLayoutKey] = useState(0); // Force re-render on layout change
    const [audioBlocked, setAudioBlocked] = useState(false);

    const {
        counters,
        displayData,
        departmentTickets,
        videos,
        currentVideoIndex,
        setCurrentVideoIndex,
        videoVolume,
        displayLayout,
        playbackMode,
        currentTime,
        lastCalledParams,
        newsItems,
        newsEnabled,
        isCounterOnBreak,
        getCounterBreakInfo,
        getBreakTimeRemaining,
    } = useQueueDisplay();

    const weather = useWeather();

    // Load branding settings
    useEffect(() => {
        const loadBranding = async () => {
            try {
                const res = await axios.get<{ settings: LoginSettings }>('/api/settings/login');
                if (res.data?.settings) {
                    setBranding(res.data.settings);
                    
                    // Update favicon if available
                    if (res.data.settings.faviconUrl) {
                        const link = document.querySelector("link[rel*='icon']") as HTMLLinkElement || document.createElement('link') as HTMLLinkElement;
                        link.type = 'image/x-icon';
                        link.rel = 'shortcut icon';
                        link.href = res.data.settings.faviconUrl;
                        document.getElementsByTagName('head')[0].appendChild(link);
                    }
                }
            } catch (error) {
                console.error('Failed to load branding:', error);
                setBranding({});
            }
        };
        loadBranding();
    }, []);

    useVideoPlayer({
        videoRef,
        videos,
        currentVideoIndex,
        setCurrentVideoIndex,
        videoVolume,
        playbackMode,
        syncKey: layoutKey,
    });

    useVoiceAnnouncement({
        audioRef,
        videoRef,
        counters,
        lastCalledParams,
    });

    useEffect(() => {
        const onBlocked = () => setAudioBlocked(true);
        window.addEventListener('optiqueue:audio-blocked', onBlocked as any);
        return () => {
            window.removeEventListener('optiqueue:audio-blocked', onBlocked as any);
        };
    }, []);

    const unlockAudio = async () => {
        const el = audioRef.current;
        if (!el) return;
        try {
            const prevVolume = el.volume;
            el.volume = 0;
            el.currentTime = 0;
            await el.play();
            el.pause();
            el.currentTime = 0;
            el.volume = prevVolume;
            setAudioBlocked(false);
        } catch {
            setAudioBlocked(true);
        }
    };

    // Handle layout changes from admin settings
    useEffect(() => {
        const handleLayoutChange = (e: StorageEvent) => {
            if (e.key === 'displayLayout' && e.newValue) {
                // Force re-render by updating a key
                setLayoutKey(prev => prev + 1);
            }
        };

        window.addEventListener('storage', handleLayoutChange);
        
        // Listen for broadcast channel layout changes
        let channel: BroadcastChannel | null = null;
        try {
            channel = new BroadcastChannel('video-volume');
            channel.addEventListener('message', (event) => {
                if (event.data?.type === 'LAYOUT_CHANGE') {
                    setLayoutKey(prev => prev + 1);
                }
            });
        } catch {
            channel = null;
        }

        return () => {
            window.removeEventListener('storage', handleLayoutChange);
            if (channel) channel.close();
        };
    }, []);

    useEffect(() => {
        setLayoutKey((prev) => prev + 1);
    }, [displayLayout]);

    const commonProps = {
        counters,
        displayData,
        videos,
        currentVideoIndex,
        departmentTickets,
        currentTime,
        videoRef,
        audioRef,
        lastCalledParams,
        weather,
        newsItems,
        newsEnabled,
        isCounterOnBreak,
        getCounterBreakInfo,
        getBreakTimeRemaining,
        branding,
    };

    return (
        <div className="h-screen w-screen overflow-hidden bg-black">
            <Head title={branding?.appName ? `Display Queue - ${branding.appName}` : 'Display Queue'} />

            {audioBlocked && (
                <div className="absolute right-4 top-4 z-50">
                    <button
                        type="button"
                        onClick={unlockAudio}
                        className="rounded-full border border-white/20 bg-black/50 px-4 py-2 text-xs font-semibold text-white backdrop-blur"
                    >
                        Enable sound
                    </button>
                </div>
            )}

            {displayLayout === 'design2' ? (
                <Design2Layout key={layoutKey} {...commonProps} />
            ) : displayLayout === 'design3' ? (
                <Design3Layout key={layoutKey} {...commonProps} />
            ) : displayLayout === 'design4' ? (
                <Design4Layout key={layoutKey} {...commonProps} />
            ) : (
                <Design1Layout key={layoutKey} {...commonProps} />
            )}
        </div>
    );
}
