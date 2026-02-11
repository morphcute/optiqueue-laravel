import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import {
    AudioLines,
    LayoutGrid,
    Check,
    Mic,
    Monitor,
    Palette,
    RefreshCw,
    Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

type LoginSettings = {
    status: 'success';
    settings: {
        displayLayout?: string;
        announcementVoice?: string;
    };
};

type LayoutChoice = 'design1' | 'design2' | 'design3' | 'design4';

export default function DisplayLayout() {
    const [layout, setLayout] = useState<LayoutChoice>('design1');
    const [voice, setVoice] = useState('');
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const channelRef = useRef<BroadcastChannel | null>(null);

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
        let mounted = true;

        const load = async () => {
            const res = await axios.get<LoginSettings>('/api/settings/login', {
                headers: { 'Cache-Control': 'no-store' },
            });
            if (!mounted) return;

            const rawLayout = String(res.data.settings.displayLayout ?? 'design1');
            const nextLayout: LayoutChoice =
                rawLayout === 'design2' || rawLayout === 'design3' || rawLayout === 'design4'
                    ? rawLayout
                    : rawLayout === '2'
                      ? 'design2'
                      : rawLayout === '3'
                        ? 'design3'
                        : rawLayout === '4'
                          ? 'design4'
                          : 'design1';

            const nextVoice = String(res.data.settings.announcementVoice ?? '');

            setLayout(nextLayout);
            setVoice(nextVoice);
            localStorage.setItem('displayLayout', nextLayout);
            localStorage.setItem('selectedVoiceURI', nextVoice);
        };

        load().catch((e) => setError(e?.message ?? 'Failed to load settings'));

        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        const synth = window.speechSynthesis;
        const loadVoices = () => setVoices(synth.getVoices());
        loadVoices();

        let attempts = 0;
        const retry = window.setInterval(() => {
            attempts += 1;
            const list = synth.getVoices();
            if (list.length > 0 || attempts >= 20) {
                window.clearInterval(retry);
                setVoices(list);
            }
        }, 500);

        synth.addEventListener('voiceschanged', loadVoices);
        if (typeof (synth as any).onvoiceschanged !== 'undefined') {
            (synth as any).onvoiceschanged = loadVoices;
        }
        return () => {
            window.clearInterval(retry);
            synth.removeEventListener('voiceschanged', loadVoices);
            if ((synth as any).onvoiceschanged === loadVoices) {
                (synth as any).onvoiceschanged = null;
            }
        };
    }, []);

    const regionDisplayNames = useMemo(() => {
        try {
            const DisplayNames = (Intl as any)?.DisplayNames as
                | (new (locales: string | string[], options: any) => { of: (code: string) => string | undefined })
                | undefined;
            if (!DisplayNames) return null;
            return new DisplayNames(['en'], { type: 'region' });
        } catch {
            return null;
        }
    }, []);

    const voiceGroups = useMemo(() => {
        const isKidsVoice = (v: SpeechSynthesisVoice) => {
            const n = `${v.name} ${v.voiceURI}`.toLowerCase();
            if (n.includes('kid') || n.includes('child') || n.includes('children')) return true;
            if (n.includes('ana')) return true;
            return false;
        };

        const findRegionCode = (lang: string): string | null => {
            const parts = String(lang || '')
                .split(/[-_]/g)
                .map((p) => p.trim())
                .filter(Boolean);

            for (let i = parts.length - 1; i >= 0; i -= 1) {
                const p = parts[i].toUpperCase();
                if (/^[A-Z]{2}$/.test(p) || /^\d{3}$/.test(p)) return p;
            }
            return null;
        };

        const kids: SpeechSynthesisVoice[] = [];
        const byCountry = new Map<string, SpeechSynthesisVoice[]>();
        for (const v of voices) {
            if (isKidsVoice(v)) {
                kids.push(v);
                continue;
            }
            const region = findRegionCode(v.lang);
            const label =
                (region && (regionDisplayNames?.of(region) || region)) || 'Other';
            const list = byCountry.get(label) || [];
            list.push(v);
            byCountry.set(label, list);
        }

        const groups = Array.from(byCountry.entries()).map(([label, list]) => {
            const sorted = list.slice().sort((a, b) => {
                const an = `${a.name} ${a.lang}`;
                const bn = `${b.name} ${b.lang}`;
                return an.localeCompare(bn);
            });
            return { label, voices: sorted };
        });

        groups.sort((a, b) => {
            if (a.label === 'Other') return 1;
            if (b.label === 'Other') return -1;
            return a.label.localeCompare(b.label);
        });

        if (kids.length > 0) {
            const sortedKids = kids.slice().sort((a, b) => {
                const an = `${a.name} ${a.lang}`;
                const bn = `${b.name} ${b.lang}`;
                return an.localeCompare(bn);
            });
            groups.unshift({ label: 'Kids', voices: sortedKids });
        }

        return groups;
    }, [voices, regionDisplayNames]);

    const layouts: Array<{
        id: LayoutChoice;
        title: string;
        subtitle: string;
        accent: string;
        icon: any;
    }> = [
        {
            id: 'design1',
            title: 'Design 1 - Red Theme',
            subtitle: 'Classic layout: video + waiting list + service status',
            accent: 'from-red-700 to-red-900',
            icon: Monitor,
        },
        {
            id: 'design2',
            title: 'Design 2 - Purple Theme',
            subtitle: 'Modern purple style with enhanced spacing',
            accent: 'from-purple-700 to-purple-900',
            icon: Palette,
        },
        {
            id: 'design3',
            title: 'Design 3 - Classic Table',
            subtitle: 'Service status table emphasizes counter/service/queue',
            accent: 'from-red-700 to-red-900',
            icon: LayoutGrid,
        },
        {
            id: 'design4',
            title: 'Design 4 - Teller & Ticket',
            subtitle: 'Big teller/ticket table, fits up to many counters',
            accent: 'from-[#800000] to-[#A00000]',
            icon: Volume2,
        },
    ];

    const broadcastLayout = (next: LayoutChoice) => {
        localStorage.setItem('displayLayout', next);
        if (channelRef.current) {
            try {
                channelRef.current.postMessage({
                    type: 'LAYOUT_CHANGE',
                    layout: next,
                });
            } catch {
            }
        }
    };

    const broadcastVoice = (voiceUri: string) => {
        localStorage.setItem('selectedVoiceURI', voiceUri);
        if (channelRef.current) {
            try {
                channelRef.current.postMessage({
                    type: 'VOICE_CHANGE',
                    voiceURI: voiceUri,
                });
            } catch {
            }
        }
    };

    const save = async () => {
        setSaving(true);
        setError(null);
        try {
            await axios.put('/api/settings/login', {
                settings: { displayLayout: layout, announcementVoice: voice },
            });
            broadcastLayout(layout);
            broadcastVoice(voice);
        } catch (e: any) {
            setError(e?.message ?? 'Failed to save');
        } finally {
            setSaving(false);
        }
    };

    const testVoice = () => {
        const utterance = new SpeechSynthesisUtterance(
            'This is a test voice announcement.',
        );
        const selected = voices.find((v) => v.voiceURI === voice);
        if (selected) utterance.voice = selected;
        utterance.rate = 1;
        utterance.pitch = 1;
        utterance.volume = 1;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
    };

    const resyncDisplays = () => {
        const layoutToSync =
            (localStorage.getItem('displayLayout') as LayoutChoice) || layout;
        const voiceToSync = localStorage.getItem('selectedVoiceURI') || voice;
        broadcastLayout(layoutToSync);
        broadcastVoice(voiceToSync);

        const volRaw = localStorage.getItem('videoVolume');
        if (volRaw) {
            const n = parseInt(volRaw, 10);
            if (Number.isFinite(n) && channelRef.current) {
                try {
                    channelRef.current.postMessage({
                        type: 'VOLUME_CHANGE',
                        volume: n,
                    });
                } catch {
                }
            }
        }

        const modeRaw = localStorage.getItem('playbackMode');
        if ((modeRaw === 'loop' || modeRaw === 'select') && channelRef.current) {
            try {
                channelRef.current.postMessage({
                    type: 'MODE_CHANGE',
                    mode: modeRaw,
                });
            } catch {
            }
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="Display Layout" />
            <div className="mx-auto w-full max-w-5xl space-y-6 py-6 sm:space-y-8 sm:py-8">
                <div>
                    <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
                        Display Layout
                    </h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Choose how the queue display screen should be organized
                    </p>
                </div>

                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
                        {error}
                    </div>
                )}

                <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
                    <div className="mb-4 flex items-center gap-2 sm:mb-6">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                            <Monitor className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                            <h2 className="text-base font-semibold text-foreground sm:text-lg">
                                Select Layout Style
                            </h2>
                            <p className="text-xs text-muted-foreground sm:text-sm">
                                Layout changes sync to all display screens
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
                        <button
                            onClick={() => {
                                setLayout('design1');
                                broadcastLayout('design1');
                            }}
                            disabled={saving}
                            className={`relative overflow-hidden rounded-lg border-2 text-left transition-all ${
                                layout === 'design1'
                                    ? 'border-red-500 ring-2 ring-red-500/50 shadow-lg'
                                    : 'border-border hover:border-red-400 hover:shadow-md'
                            }`}
                            type="button"
                        >
                            <div className="aspect-video bg-linear-to-br from-black to-gray-900">
                                <div className="flex h-full flex-col">
                                    <div className="flex h-12 items-center border-b-2 border-red-900 bg-linear-to-r from-red-800 via-red-700 to-red-800 px-3">
                                        <div className="mr-2 h-8 w-16 rounded bg-white/20" />
                                        <div className="flex-1 text-center">
                                            <div className="text-lg font-black text-white">
                                                OptiQueue
                                            </div>
                                            <div className="text-[10px] font-semibold text-white">
                                                MANUEL S. ENVERGA UNIVERSITY
                                                FOUNDATION
                                            </div>
                                        </div>
                                        <div className="text-right font-mono text-sm font-bold text-white">
                                            14:30
                                        </div>
                                    </div>

                                    <div className="flex flex-1 gap-2 p-3">
                                        <div className="flex w-1/3 flex-col gap-2">
                                            <div className="flex-1 rounded border-[3px] border-red-700 bg-red-900" />
                                            <div className="h-24 overflow-hidden rounded border-[3px] border-red-700 bg-white">
                                                <div className="flex h-8 items-center justify-center bg-linear-to-r from-red-700 to-red-600">
                                                    <span className="text-xs font-black uppercase text-white">
                                                        WAITING
                                                    </span>
                                                </div>
                                                <div className="grid flex-1 grid-cols-3 gap-2 p-2">
                                                    {['ACC', 'CASH', 'REG'].map(
                                                        (dept) => (
                                                            <div
                                                                key={dept}
                                                                className="space-y-1"
                                                            >
                                                                <div className="rounded bg-linear-to-r from-red-700 to-red-600 text-center text-[10px] font-bold text-white">
                                                                    {dept}
                                                                </div>
                                                                <div className="rounded bg-yellow-400 text-center text-[10px] font-black text-gray-900">
                                                                    ###
                                                                </div>
                                                            </div>
                                                        ),
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex w-2/3 flex-col gap-2">
                                            {[1, 2, 3].map((i) => (
                                                <div
                                                    key={i}
                                                    className="flex flex-1 overflow-hidden rounded border-[3px] border-red-700 bg-linear-to-br from-white to-gray-50"
                                                >
                                                    <div className="flex w-14 flex-col items-center justify-center border-r-2 border-red-900 bg-linear-to-b from-red-700 to-red-800">
                                                        <span className="text-[10px] font-bold uppercase text-white">
                                                            CNT
                                                        </span>
                                                        <span className="text-xl font-black text-white">
                                                            {i}
                                                        </span>
                                                    </div>
                                                    <div className="flex flex-1 items-center justify-between gap-2 px-3">
                                                        <div className="flex-1">
                                                            <span className="text-[10px] font-bold uppercase text-gray-600">
                                                                Ticket
                                                            </span>
                                                            <div className="mt-1 rounded bg-slate-900 px-2 py-1 text-center text-sm font-black tracking-[0.25em] text-white">
                                                                {i === 1
                                                                    ? '####'
                                                                    : '—'}
                                                            </div>
                                                        </div>
                                                        <div className="w-32">
                                                            <span className="text-[10px] font-bold uppercase text-gray-600">
                                                                Service
                                                            </span>
                                                            <div className="mt-1 truncate rounded border border-gray-300 bg-white px-2 py-1 text-xs font-semibold text-gray-800">
                                                                {i === 1
                                                                    ? 'Service'
                                                                    : '—'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {layout === 'design1' ? (
                                <div className="absolute right-3 top-3 rounded-full bg-red-500 p-2 text-white shadow-lg">
                                    <Check className="h-5 w-5" />
                                </div>
                            ) : null}

                            <div className="border-t bg-card p-4">
                                <p className="flex items-center gap-2 text-sm font-semibold">
                                    {layout === 'design1' ? (
                                        <Check className="h-4 w-4 text-red-500" />
                                    ) : null}
                                    Design 1 - Red Theme
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Classic design with video left and service
                                    list right
                                </p>
                            </div>
                        </button>

                        <button
                            onClick={() => {
                                setLayout('design2');
                                broadcastLayout('design2');
                            }}
                            disabled={saving}
                            className={`relative overflow-hidden rounded-lg border-2 text-left transition-all ${
                                layout === 'design2'
                                    ? 'border-purple-500 ring-2 ring-purple-500/50 shadow-lg'
                                    : 'border-border hover:border-purple-400 hover:shadow-md'
                            }`}
                            type="button"
                        >
                            <div className="aspect-video bg-linear-to-br from-slate-900 to-slate-800">
                                <div className="flex h-full flex-col">
                                    <div className="flex h-12 items-center border-b-2 border-purple-900 bg-linear-to-r from-indigo-600 via-purple-600 to-pink-600 px-3">
                                        <div className="mr-2 h-8 w-16 rounded bg-white/20" />
                                        <div className="flex-1 text-center">
                                            <div className="text-lg font-black text-white">
                                                OptiQueue
                                            </div>
                                            <div className="text-[10px] font-semibold text-purple-100">
                                                DISPLAY THEME
                                            </div>
                                        </div>
                                        <div className="text-right font-mono text-sm font-bold text-white">
                                            14:30
                                        </div>
                                    </div>

                                    <div className="flex flex-1 gap-2 p-3">
                                        <div className="flex w-[40%] flex-col gap-2">
                                            <div className="flex-1 rounded border-[3px] border-purple-500 bg-purple-900" />
                                            <div className="h-24 rounded border-[3px] border-purple-500 bg-white/90" />
                                        </div>
                                        <div className="flex w-[60%] flex-col gap-2">
                                            <div className="h-8 rounded bg-white/90" />
                                            <div className="grid flex-1 grid-cols-2 gap-2">
                                                {Array.from({ length: 6 }).map(
                                                    (_, i) => (
                                                        <div
                                                            key={i}
                                                            className="rounded bg-white/90"
                                                        />
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {layout === 'design2' ? (
                                <div className="absolute right-3 top-3 rounded-full bg-purple-500 p-2 text-white shadow-lg">
                                    <Check className="h-5 w-5" />
                                </div>
                            ) : null}

                            <div className="border-t bg-card p-4">
                                <p className="flex items-center gap-2 text-sm font-semibold">
                                    {layout === 'design2' ? (
                                        <Check className="h-4 w-4 text-purple-500" />
                                    ) : null}
                                    Design 2 - Purple Theme
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Modern card layout with purple styling
                                </p>
                            </div>
                        </button>

                        <button
                            onClick={() => {
                                setLayout('design3');
                                broadcastLayout('design3');
                            }}
                            disabled={saving}
                            className={`relative overflow-hidden rounded-lg border-2 text-left transition-all ${
                                layout === 'design3'
                                    ? 'border-red-500 ring-2 ring-red-500/50 shadow-lg'
                                    : 'border-border hover:border-red-400 hover:shadow-md'
                            }`}
                            type="button"
                        >
                            <div className="aspect-video bg-linear-to-br from-black to-gray-900">
                                <div className="flex h-full flex-col">
                                    <div className="flex h-12 items-center border-b-2 border-red-900 bg-linear-to-r from-red-800 via-red-700 to-red-800 px-3">
                                        <div className="mr-2 h-8 w-16 rounded bg-white/20" />
                                        <div className="flex-1 text-center">
                                            <div className="text-lg font-black text-white">
                                                OptiQueue
                                            </div>
                                            <div className="text-[10px] font-semibold text-white">
                                                SERVICE STATUS
                                            </div>
                                        </div>
                                        <div className="text-right font-mono text-sm font-bold text-white">
                                            14:30
                                        </div>
                                    </div>

                                    <div className="flex flex-1 gap-2 p-3">
                                        <div className="flex w-1/3 flex-col gap-2">
                                            <div className="flex-1 rounded border-[3px] border-red-700 bg-red-900" />
                                            <div className="h-24 rounded border-[3px] border-red-700 bg-white/90" />
                                        </div>
                                        <div className="flex w-2/3 flex-col gap-2 rounded border-[3px] border-red-700 bg-white/90 p-2">
                                            <div className="h-6 rounded bg-red-700" />
                                            <div className="grid flex-1 grid-cols-3 gap-2">
                                                {Array.from({ length: 9 }).map(
                                                    (_, i) => (
                                                        <div
                                                            key={i}
                                                            className="rounded bg-slate-100"
                                                        />
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {layout === 'design3' ? (
                                <div className="absolute right-3 top-3 rounded-full bg-red-500 p-2 text-white shadow-lg">
                                    <Check className="h-5 w-5" />
                                </div>
                            ) : null}

                            <div className="border-t bg-card p-4">
                                <p className="flex items-center gap-2 text-sm font-semibold">
                                    {layout === 'design3' ? (
                                        <Check className="h-4 w-4 text-red-500" />
                                    ) : null}
                                    Design 3 - Classic Table
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Table-style service status layout
                                </p>
                            </div>
                        </button>

                        <button
                            onClick={() => {
                                setLayout('design4');
                                broadcastLayout('design4');
                            }}
                            disabled={saving}
                            className={`relative overflow-hidden rounded-lg border-2 text-left transition-all ${
                                layout === 'design4'
                                    ? 'border-red-500 ring-2 ring-red-500/50 shadow-lg'
                                    : 'border-border hover:border-red-400 hover:shadow-md'
                            }`}
                            type="button"
                        >
                            <div className="aspect-video bg-linear-to-br from-black to-gray-900">
                                <div className="flex h-full flex-col">
                                    <div className="flex h-12 items-center border-b-2 border-red-900 bg-linear-to-r from-red-800 via-red-700 to-red-800 px-3">
                                        <div className="mr-2 h-8 w-16 rounded bg-white/20" />
                                        <div className="flex-1 text-center">
                                            <div className="text-lg font-black text-white">
                                                OptiQueue
                                            </div>
                                            <div className="text-[10px] font-semibold text-white">
                                                TELLER / TICKET
                                            </div>
                                        </div>
                                        <div className="text-right font-mono text-sm font-bold text-white">
                                            14:30
                                        </div>
                                    </div>

                                    <div className="flex flex-1 gap-2 p-3">
                                        <div className="flex w-[45%] flex-col gap-2">
                                            <div className="flex-1 rounded border-[3px] border-[#800000] bg-[#400000]" />
                                            <div className="h-24 rounded border-[3px] border-[#800000] bg-white/90" />
                                        </div>
                                        <div className="flex w-[55%] flex-col overflow-hidden rounded border-[3px] border-[#800000] bg-white/90">
                                            <div className="flex h-8 bg-[#800000] text-white">
                                                <div className="flex-1 border-r border-white/20 text-center text-xs font-black leading-8">
                                                    TELLER
                                                </div>
                                                <div className="flex-1 text-center text-xs font-black leading-8">
                                                    TICKET
                                                </div>
                                            </div>
                                            <div className="grid flex-1 grid-cols-2 gap-2 p-2">
                                                {Array.from({ length: 8 }).map(
                                                    (_, i) => (
                                                        <div
                                                            key={i}
                                                            className="rounded bg-slate-100"
                                                        />
                                                    ),
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {layout === 'design4' ? (
                                <div className="absolute right-3 top-3 rounded-full bg-red-500 p-2 text-white shadow-lg">
                                    <Check className="h-5 w-5" />
                                </div>
                            ) : null}

                            <div className="border-t bg-card p-4">
                                <p className="flex items-center gap-2 text-sm font-semibold">
                                    {layout === 'design4' ? (
                                        <Check className="h-4 w-4 text-red-500" />
                                    ) : null}
                                    Design 4 - Teller & Ticket
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Split teller and ticket table display
                                </p>
                            </div>
                        </button>
                    </div>
                </div>

                <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
                    <div className="mb-4 flex items-center gap-2 sm:mb-6">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                            <AudioLines className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                            <h2 className="text-base font-semibold text-foreground sm:text-lg">
                                Voice Announcement Settings
                            </h2>
                            <p className="text-xs text-muted-foreground sm:text-sm">
                                Select voice used for text-to-speech announcements
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <select
                            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                            value={voice}
                            onChange={(e) => {
                                setVoice(e.target.value);
                                broadcastVoice(e.target.value);
                            }}
                        >
                            <option value="">Default Voice</option>
                            {voiceGroups.map((g) => (
                                <optgroup key={g.label} label={g.label}>
                                    {g.voices.map((v, idx) => (
                                        <option
                                            key={`${g.label}::${v.voiceURI}::${v.lang}::${v.name}::${idx}`}
                                            value={v.voiceURI}
                                        >
                                            {v.name} - {v.lang}
                                        </option>
                                    ))}
                                </optgroup>
                            ))}
                        </select>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={testVoice}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium hover:bg-secondary/80"
                            >
                                <Mic className="h-4 w-4" />
                                Test Voice
                            </button>
                            <button
                                type="button"
                                onClick={resyncDisplays}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium hover:bg-secondary/80"
                            >
                                <RefreshCw className="h-4 w-4" />
                                Resync Displays
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={save}
                        disabled={saving}
                        className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50"
                    >
                        {saving ? 'Saving…' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
