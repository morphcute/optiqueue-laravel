import type {
    CallData,
    CounterData,
    DepartmentTickets,
    DisplayData,
    DisplayLayout,
    Video,
} from '@/types/display';
import { useEffect, useMemo, useRef, useState } from 'react';

type NewsItem = { message: string; active?: boolean } | string;

type SettingsEvent = {
    displayLayout?: DisplayLayout | string;
    announcementVoice?: string;
    videoVolume?: number;
};

function formatManilaTimeHMS(date: Date): string {
    try {
        return new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
        }).format(date);
    } catch {
        return date.toLocaleTimeString();
    }
}

function normalizeLayout(value: unknown): DisplayLayout {
    const v = String(value ?? '').trim();
    if (v === 'design1' || v === 'design2' || v === 'design3' || v === 'design4')
        return v;
    if (v === '1' || v === '2' || v === '3' || v === '4') return (`design${v}` as DisplayLayout);
    return 'design1';
}

export function useQueueDisplay() {
    const [counters, setCounters] = useState<CounterData[]>([]);
    const [displayData, setDisplayData] = useState<DisplayData>({});
    const [departmentTickets, setDepartmentTickets] = useState<DepartmentTickets>({});
    const [videos, setVideos] = useState<Video[]>([]);
    const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
    const [videoVolume, setVideoVolume] = useState(70);
    const [displayLayout, setDisplayLayout] = useState<DisplayLayout>('design1');
    const [playbackMode, setPlaybackMode] = useState<'loop' | 'select'>('select');
    const [newsItems, setNewsItems] = useState<string[]>([]);
    const [newsEnabled, setNewsEnabled] = useState(false);
    const [currentTime, setCurrentTime] = useState(formatManilaTimeHMS(new Date()));
    const [lastCalledParams, setLastCalledParams] = useState<{
        counterId: number;
        ticketNumber: string;
        timestamp: number;
    } | null>(null);
    const [breakStatus, setBreakStatus] = useState<Record<number, {
        isOnBreak: boolean;
        breakReason?: string;
        breakEndTime?: string;
    }>>({});

    const lastAckedIdsRef = useRef<Set<number>>(new Set());
    const lastTicketByCounterRef = useRef<Record<number, string>>({});
    const seenCallIdsRef = useRef<Set<number>>(new Set());
    const callsHydratedRef = useRef(false);
    const announceTimersRef = useRef<number[]>([]);
    const channelRef = useRef<BroadcastChannel | null>(null);
    const lastVideosSignatureRef = useRef<string>('');
    const videosRef = useRef<Video[]>([]);
    const currentVideoIndexRef = useRef<number>(0);

    useEffect(() => {
        return () => {
            announceTimersRef.current.forEach((id) => window.clearTimeout(id));
            announceTimersRef.current = [];
        };
    }, []);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setCurrentTime(formatManilaTimeHMS(new Date()));
        }, 1000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        videosRef.current = videos;
    }, [videos]);

    useEffect(() => {
        currentVideoIndexRef.current = currentVideoIndex;
    }, [currentVideoIndex]);

    useEffect(() => {
        const savedLayout = localStorage.getItem('displayLayout');
        const savedMode = localStorage.getItem('playbackMode');
        const savedVolume = localStorage.getItem('videoVolume');
        if (savedLayout) setDisplayLayout(normalizeLayout(savedLayout));
        if (savedMode === 'loop' || savedMode === 'select') setPlaybackMode(savedMode);
        if (savedVolume) {
            const n = parseInt(savedVolume, 10);
            if (Number.isFinite(n)) setVideoVolume(n);
        }
    }, []);

    // Listen for break status updates via localStorage events
    useEffect(() => {
        const onStorage = (e: StorageEvent) => {
            if (e.key === 'optiqueue:break:updated' && e.newValue) {
                // Force refresh break status when break updates are broadcast
                setTimeout(() => {
                    // The SSE events will pick up the updated break status on next poll
                    // This just ensures the display refreshes quickly
                }, 100);
            }
            
            // Handle break reason updates from localStorage
            if (e.key === 'optiqueue:break:reason' && e.newValue) {
                const breakReason = e.newValue;
                setBreakStatus(prev => {
                    const updated = { ...prev };
                    // Update break reason for all counters that are on break
                    Object.keys(updated).forEach(counterId => {
                        if (updated[parseInt(counterId)]?.isOnBreak) {
                            updated[parseInt(counterId)] = {
                                ...updated[parseInt(counterId)],
                                breakReason: breakReason
                            };
                        }
                    });
                    return updated;
                });
            }
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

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
        const ch = channelRef.current;
        if (!ch) return;

        const onMessage = (event: MessageEvent<any>) => {
            const data = event.data;
            if (!data?.type) return;
            if (data.type === 'VOLUME_CHANGE' && typeof data.volume === 'number') {
                setVideoVolume(data.volume);
                localStorage.setItem('videoVolume', String(data.volume));
            }
            if (data.type === 'LAYOUT_CHANGE' && data.layout) {
                const layout = normalizeLayout(data.layout);
                setDisplayLayout(layout);
                localStorage.setItem('displayLayout', layout);
            }
            if (data.type === 'MODE_CHANGE' && (data.mode === 'loop' || data.mode === 'select')) {
                setPlaybackMode(data.mode);
                localStorage.setItem('playbackMode', data.mode);
            }
        };

        ch.addEventListener('message', onMessage);
        return () => ch.removeEventListener('message', onMessage);
    }, []);

    useEffect(() => {
        const run = async () => {
            try {
                const res = await fetch('/api/counters', { cache: 'no-store' });
                if (!res.ok) return;
                const data = await res.json();
                const list: any[] = data?.counters ?? data ?? [];
                const mapped: CounterData[] = list.map((c: any) => ({
                    CountersID: Number(c.id ?? c.CountersID ?? c.counter_id ?? 0),
                    counterName: String(c.name ?? c.counterName ?? c.counter_name ?? ''),
                    status: String(c.status ?? ''),
                }));
                setCounters(mapped.filter((c) => c.CountersID));
            } catch {
                return;
            }
        };
        run();
    }, []);

    const counterIndexById = useMemo(() => {
        const m = new Map<number, number>();
        counters.forEach((c, idx) => m.set(c.CountersID, idx));
        return m;
    }, [counters]);

    const queueAnnouncements = (calls: CallData[]) => {
        if (!calls.length) return;
        announceTimersRef.current.forEach((id) => window.clearTimeout(id));
        announceTimersRef.current = [];

        calls.forEach((call, idx) => {
            if (!call?.TicketNumber || !call?.CountersID) return;
            const timerId = window.setTimeout(() => {
                setLastCalledParams({
                    counterId: call.CountersID,
                    ticketNumber: call.TicketNumber,
                    timestamp: Date.now(),
                });
            }, idx * 300);
            announceTimersRef.current.push(timerId);
        });
    };

    const applyCalls = (calls: CallData[], opts?: { announce?: CallData[] }) => {
        if (!counters.length) return;

        const next: DisplayData = {};
        calls.forEach((call) => {
            const idx = counterIndexById.get(call.CountersID);
            if (idx === undefined) return;
            next[idx] = {
                service: call.ServiceName || '—',
                ticket: call.TicketNumber || '—',
            };

            if (call.TicketNumber) {
                lastTicketByCounterRef.current[call.CountersID] = call.TicketNumber;
            }
        });

        counters.forEach((c, idx) => {
            if (!next[idx]) next[idx] = { service: '—', ticket: '—' };
        });

        setDisplayData(next);

        const announceCalls = opts?.announce ?? [];
        if (announceCalls.length) queueAnnouncements(announceCalls);
    };

    const applyVideos = (incoming: Video[]) => {
        const mode = playbackMode;
        let filtered = incoming;
        if (mode === 'select') {
            const selected = incoming.find((v) => v.isSelected === 1);
            filtered = selected ? [selected] : [];
        }
        if (mode === 'loop') {
            filtered = incoming.filter((v) => v.isLoop === 1);
        }

        const signature =
            mode +
            '|' +
            filtered
                .map(
                    (v) =>
                        `${v.id}:${v.url}:${v.isLoop ?? 0}:${v.isSelected ?? 0}`,
                )
                .join('|');

        if (signature === lastVideosSignatureRef.current) return;

        const prev = videosRef.current;
        const prevCurrent = prev[currentVideoIndexRef.current];
        const prevCurrentId = prevCurrent?.id ?? null;

        lastVideosSignatureRef.current = signature;
        setVideos(filtered);
        setCurrentVideoIndex(() => {
            if (filtered.length === 0) return 0;
            if (prevCurrentId !== null) {
                const nextIndex = filtered.findIndex((v) => v.id === prevCurrentId);
                if (nextIndex >= 0) return nextIndex;
            }
            return 0;
        });
    };

    const baseTransport = useMemo<'sse' | 'polling'>(() => {
        const raw = String(
            (import.meta as any).env?.VITE_DISPLAY_TRANSPORT ?? '',
        ).toLowerCase();
        if (raw === 'sse' || raw === 'polling') return raw;
        return (import.meta as any).env?.PROD ? 'polling' : 'sse';
    }, []);

    const [transport, setTransport] = useState<'sse' | 'polling'>(baseTransport);

    useEffect(() => {
        if (transport === 'sse') {
            let es: EventSource | null = null;
            let cancelled = false;
            let failures = 0;
            let lastFailureAt = 0;

            const handleCalls = (calls: CallData[]) => {
                const callIds = calls.map((c) => c.CallID).filter(Boolean) as number[];
                if (!callsHydratedRef.current) {
                    callIds.forEach((id) => seenCallIdsRef.current.add(id));
                    callsHydratedRef.current = true;
                    applyCalls(calls);
                } else {
                    const announce = calls.filter(
                        (c) => !!c.CallID && !seenCallIdsRef.current.has(c.CallID),
                    );
                    announce.forEach((c) => {
                        if (c.CallID) seenCallIdsRef.current.add(c.CallID);
                    });
                    applyCalls(calls, { announce });
                }

                if (counters.length > 0) {
                    const newIds = callIds.filter((id) => !lastAckedIdsRef.current.has(id));
                    if (newIds.length) {
                        newIds.forEach((id) => lastAckedIdsRef.current.add(id));
                        fetch('/api/queue/ack-calls', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ callIds: newIds }),
                        }).catch(() => null);
                    }
                }
            };

            const connect = () => {
                if (cancelled) return;
                if (es) es.close();

                es = new EventSource('/api/queue/display-sse');

                es.addEventListener('calls', (event: MessageEvent) => {
                    try {
                        const payload = JSON.parse(event.data);
                        const calls = (payload?.calls ?? payload?.data?.calls ?? []) as CallData[];
                        handleCalls(calls);
                    } catch {
                        return;
                    }
                });

                es.addEventListener('department_tickets', (event: MessageEvent) => {
                    try {
                        const payload = JSON.parse(event.data);
                        const tickets = (payload?.tickets ?? payload?.data?.tickets ?? {}) as DepartmentTickets;
                        setDepartmentTickets(tickets);
                    } catch {
                        return;
                    }
                });

                es.addEventListener('videos', (event: MessageEvent) => {
                    try {
                        const payload = JSON.parse(event.data);
                        const list = (payload?.videos ?? payload?.data?.videos ?? []) as Video[];
                        applyVideos(list);
                    } catch {
                        return;
                    }
                });

                es.addEventListener('news', (event: MessageEvent) => {
                    try {
                        const payload = JSON.parse(event.data);
                        const enabled = !!payload?.enabled;
                        const items = (payload?.items ?? []) as NewsItem[];
                        setNewsEnabled(enabled);
                        setNewsItems(
                            items
                                .map((i) => (typeof i === 'string' ? i : i.message))
                                .filter((m) => !!m && String(m).trim().length > 0),
                        );
                    } catch {
                        return;
                    }
                });

                es.addEventListener('break_status', (event: MessageEvent) => {
                    try {
                        const payload = JSON.parse(event.data);
                        const breaks = payload?.breaks ?? [];
                        const breakMap: Record<number, {
                            isOnBreak: boolean;
                            breakReason?: string;
                            breakEndTime?: string;
                        }> = {};
                        
                        breaks.forEach((breakItem: any) => {
                            breakMap[breakItem.counterId] = {
                                isOnBreak: breakItem.isOnBreak,
                                breakReason: breakItem.breakReason,
                                breakEndTime: breakItem.breakEndTime,
                            };
                        });
                        
                        setBreakStatus(breakMap);
                    } catch {
                        return;
                    }
                });

                es.addEventListener('settings', (event: MessageEvent) => {
                    try {
                        const payload = JSON.parse(event.data) as SettingsEvent;
                        if (payload.displayLayout) {
                            const layout = normalizeLayout(payload.displayLayout);
                            setDisplayLayout(layout);
                            localStorage.setItem('displayLayout', layout);
                        }
                        if (typeof payload.videoVolume === 'number') {
                            setVideoVolume(payload.videoVolume);
                            localStorage.setItem('videoVolume', String(payload.videoVolume));
                        }
                        if (typeof payload.announcementVoice === 'string') {
                            localStorage.setItem('selectedVoiceURI', payload.announcementVoice);
                        }
                    } catch {
                        return;
                    }
                });

                es.onerror = () => {
                    if (!es) return;
                    es.close();
                    es = null;
                    const now = Date.now();
                    failures = now - lastFailureAt < 15000 ? failures + 1 : 1;
                    lastFailureAt = now;
                    if (failures >= 3) {
                        setTransport('polling');
                        return;
                    }
                    window.setTimeout(() => connect(), 2000);
                };
            };

            connect();

            return () => {
                cancelled = true;
                if (es) es.close();
            };
        }

        let cancelled = false;

        const handleCalls = (calls: CallData[]) => {
            const callIds = calls.map((c) => c.CallID).filter(Boolean) as number[];
            if (!callsHydratedRef.current) {
                callIds.forEach((id) => seenCallIdsRef.current.add(id));
                callsHydratedRef.current = true;
                applyCalls(calls);
            } else {
                const announce = calls.filter(
                    (c) => !!c.CallID && !seenCallIdsRef.current.has(c.CallID),
                );
                announce.forEach((c) => {
                    if (c.CallID) seenCallIdsRef.current.add(c.CallID);
                });
                applyCalls(calls, { announce });
            }

            if (counters.length > 0) {
                const newIds = callIds.filter((id) => !lastAckedIdsRef.current.has(id));
                if (newIds.length) {
                    newIds.forEach((id) => lastAckedIdsRef.current.add(id));
                    fetch('/api/queue/ack-calls', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ callIds: newIds }),
                    }).catch(() => null);
                }
            }
        };

        const pollCalls = async () => {
            try {
                const res = await fetch('/api/queue/display-calls', { cache: 'no-store' });
                if (!res.ok) return;
                const payload = await res.json();
                const calls = (payload?.calls ?? []) as CallData[];
                handleCalls(calls);
            } catch {
                return;
            }
        };

        const pollTickets = async () => {
            try {
                const res = await fetch('/api/queue/department-tickets', { cache: 'no-store' });
                if (!res.ok) return;
                const payload = await res.json();
                const tickets = (payload?.tickets ?? {}) as DepartmentTickets;
                setDepartmentTickets(tickets);
            } catch {
                return;
            }
        };

        const pollVideos = async () => {
            try {
                const res = await fetch('/api/videos', { cache: 'no-store' });
                if (!res.ok) return;
                const payload = await res.json();
                const list = (payload?.videos ?? []) as Video[];
                applyVideos(list);
                if (typeof payload?.volume === 'number') {
                    setVideoVolume(payload.volume);
                    localStorage.setItem('videoVolume', String(payload.volume));
                }
            } catch {
                return;
            }
        };

        const pollNews = async () => {
            try {
                const res = await fetch('/api/display/news-flash', { cache: 'no-store' });
                if (!res.ok) return;
                const payload = await res.json();
                const enabled = !!payload?.enabled;
                const items = (payload?.items ?? []) as NewsItem[];
                setNewsEnabled(enabled);
                setNewsItems(
                    items
                        .map((i) => (typeof i === 'string' ? i : i.message))
                        .filter((m) => !!m && String(m).trim().length > 0),
                );
            } catch {
                return;
            }
        };

        const pollBreaks = async () => {
            try {
                const res = await fetch('/api/counters/break-status', { cache: 'no-store' });
                if (!res.ok) return;
                const payload = await res.json();
                const countersList = payload?.counters ?? [];
                const breakMap: Record<number, {
                    isOnBreak: boolean;
                    breakReason?: string;
                    breakEndTime?: string;
                }> = {};
                (Array.isArray(countersList) ? countersList : []).forEach((c: any) => {
                    const id = Number(c?.id ?? 0);
                    if (!id) return;
                    breakMap[id] = {
                        isOnBreak: Boolean(c?.is_on_break ?? c?.isOnBreak),
                        breakReason: c?.break_reason ?? c?.breakReason ?? undefined,
                        breakEndTime: c?.break_end_time ?? c?.breakEndTime ?? undefined,
                    };
                });
                setBreakStatus(breakMap);
            } catch {
                return;
            }
        };

        const pollSettings = async () => {
            try {
                const res = await fetch('/api/settings/login', { cache: 'no-store' });
                if (!res.ok) return;
                const payload = await res.json();
                const settings = payload?.settings ?? {};
                if (settings?.displayLayout) {
                    const layout = normalizeLayout(settings.displayLayout);
                    setDisplayLayout(layout);
                    localStorage.setItem('displayLayout', layout);
                }
                if (typeof settings?.videoVolume === 'number') {
                    const n = Math.round(settings.videoVolume <= 1 ? settings.videoVolume * 100 : settings.videoVolume);
                    if (Number.isFinite(n)) {
                        setVideoVolume(n);
                        localStorage.setItem('videoVolume', String(n));
                    }
                }
                if (typeof settings?.announcementVoice === 'string') {
                    localStorage.setItem('selectedVoiceURI', settings.announcementVoice);
                }
            } catch {
                return;
            }
        };

        void pollCalls();
        void pollTickets();
        void pollVideos();
        void pollNews();
        void pollBreaks();
        void pollSettings();

        const timers = [
            window.setInterval(() => { if (!cancelled) void pollCalls(); }, 1500),
            window.setInterval(() => { if (!cancelled) void pollTickets(); }, 2500),
            window.setInterval(() => { if (!cancelled) void pollBreaks(); }, 2500),
            window.setInterval(() => { if (!cancelled) void pollVideos(); }, 5000),
            window.setInterval(() => { if (!cancelled) void pollNews(); }, 10000),
            window.setInterval(() => { if (!cancelled) void pollSettings(); }, 15000),
        ];

        return () => {
            cancelled = true;
            timers.forEach((t) => window.clearInterval(t));
        };
    }, [counterIndexById, playbackMode, transport, counters.length]);

    const isCounterOnBreak = (counterId: number): boolean => {
        return breakStatus[counterId]?.isOnBreak ?? false;
    };

    const getCounterBreakInfo = (counterId: number) => {
        const status = breakStatus[counterId];
        if (!status?.isOnBreak) return null;
        
        // Get break reason from localStorage for real-time display
        const breakReason = localStorage.getItem('optiqueue:break:reason') || '';
        
        return {
            breakReason: breakReason,
        };
    };

    const getBreakTimeRemaining = (counterId: number): string => {
        const status = breakStatus[counterId];
        if (!status?.isOnBreak || !status.breakEndTime) return '';
        
        // Use client-side countdown for smooth updates
        const now = new Date().getTime();
        const endTime = new Date(status.breakEndTime).getTime();
        const diff = endTime - now;
        
        if (diff <= 0) return '';
        
        const totalSeconds = Math.floor(diff / 1000);
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        
        return `${mins}:${String(secs).padStart(2, '0')}`;
    };

    return {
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
        breakStatus,
        isCounterOnBreak,
        getCounterBreakInfo,
        getBreakTimeRemaining,
    };
}
