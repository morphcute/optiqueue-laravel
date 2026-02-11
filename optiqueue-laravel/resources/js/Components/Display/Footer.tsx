import { useEffect, useMemo, useRef, useState } from 'react';

type LoginSettings = {
    appName?: string;
    footerText?: string;
};

type NewsPayload = {
    enabled: boolean;
    items: Array<{ message: string; active?: boolean } | string>;
};

type Props = {
    variant?: 'red' | 'purple' | 'slate' | 'glass';
    newsItems?: string[];
    newsEnabled?: boolean;
    branding?: LoginSettings;
};

export default function Footer({
    variant = 'red',
    newsItems,
    newsEnabled,
    branding,
}: Props) {
    const [news, setNews] = useState<NewsPayload>({ enabled: false, items: [] });
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [duration, setDuration] = useState(18);

    const localItems = useMemo(() => {
        const enabled = newsEnabled ?? news.enabled;
        if (!enabled) return [];
        const raw = newsItems ?? news.items;
        return (raw || [])
            .map((i) => (typeof i === 'string' ? i : i.message))
            .filter((m) => !!m && String(m).trim().length > 0);
    }, [newsEnabled, newsItems, news.enabled, news.items]);

    // Fetch news only if not provided via props
    useEffect(() => {
        if (newsItems !== undefined || newsEnabled !== undefined) return;

        let cancelled = false;
        const run = async () => {
            try {
                const res = await fetch('/api/display/news-flash', {
                    cache: 'no-store',
                });
                if (!res.ok) return;
                const data = await res.json();
                if (cancelled) return;
                setNews({
                    enabled: !!data?.enabled,
                    items: data?.items ?? [],
                });
            } catch {
                return;
            }
        };
        run();

        const channel =
            typeof BroadcastChannel !== 'undefined'
                ? new BroadcastChannel('optiqueue-newsflash')
                : null;

        const onMessage = () => run();
        if (channel) channel.addEventListener('message', onMessage);

        const onStorage = (e: StorageEvent) => {
            if (e.key === 'optiqueue:newsflash:updated') run();
        };
        window.addEventListener('storage', onStorage);

        const interval = window.setInterval(run, 10000);

        return () => {
            cancelled = true;
            window.clearInterval(interval);
            window.removeEventListener('storage', onStorage);
            if (channel) channel.close();
        };
    }, [newsItems, newsEnabled]);

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        
        const announcementText = localItems.join(' • ');
        const totalChars = announcementText.length;
        const wordCount = announcementText.split(/\s+/).length;
        
        // Get user-defined speed from localStorage (words per minute)
        const savedSpeed = localStorage.getItem('newsFlashSpeed');
        const wordsPerMinute = savedSpeed ? parseInt(savedSpeed, 10) : 160; // Default 160 WPM
        
        // News ticker reading speed calculation
        // Standard reading speed: ~200-250 words per minute for comfortable reading
        // For news tickers, we want slightly slower: ~150-180 words per minute
        // Plus buffer time for people to notice and start reading
        
        const secondsPerWord = 60 / wordsPerMinute;
        const baseReadingTime = wordCount * secondsPerWord;
        
        // Add buffer time for people to notice the ticker (2-4 seconds)
        const noticeBuffer = Math.max(2, Math.min(4, wordCount * 0.3));
        
        // Calculate final duration
        const readingDuration = baseReadingTime + noticeBuffer;
        
        // Ensure reasonable bounds
        const minDuration = 12; // Minimum 12 seconds for very short content
        const maxDuration = 45; // Maximum 45 seconds for very long content
        
        const nextDuration = Math.max(minDuration, Math.min(maxDuration, readingDuration));
        setDuration(nextDuration);
    }, [localItems]);

    const gradients = {
        red: 'from-slate-950 via-red-950 to-slate-950',
        purple: 'from-slate-950 via-purple-950 to-slate-950',
        slate: 'from-slate-900 via-slate-800 to-slate-900',
        glass: 'from-black via-slate-950 to-black',
    };

    const border = 'border-t border-slate-800';

    const footerText =
        branding?.footerText?.trim() ||
        `© ${new Date().getFullYear()} ${branding?.appName || 'OptiQueue'}. All rights reserved.`;

    // Add dev credits
    const devCredits = "Devs: Kim Lester Evangelista & Ronnel Maala";

    return (
        <div
            className={`flex-shrink-0 ${border} bg-gradient-to-r ${gradients[variant]} px-6 py-3`}
        >
            <div className="flex items-center justify-between gap-6">
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-200">
                    {footerText}
                </div>

                <div className="min-w-0 flex-1">
                    {localItems.length > 0 && newsEnabled ? (
                        <div
                            ref={containerRef}
                            className="display-marquee mask-linear-fade overflow-hidden rounded-md bg-slate-800 px-3 py-1.5"
                            style={{
                                ['--marquee-duration' as any]: `${duration}s`,
                            }}
                        >
                            <div className="display-marquee-track whitespace-nowrap text-xs font-semibold text-slate-100">
                                <span>{localItems.join(' • ')}</span>
                                <span aria-hidden="true">
                                    {localItems.join(' • ')}
                                </span>
                            </div>
                        </div>
                    ) : null}
                </div>

                <div className="text-right text-[10px] font-semibold text-red-300 tracking-wide">
                    {devCredits}
                </div>
            </div>
        </div>
    );
}
