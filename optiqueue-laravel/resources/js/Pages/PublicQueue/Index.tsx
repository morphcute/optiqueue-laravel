import { Head } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { formatManilaTime } from '@/lib/time';
import axios from 'axios';
import {
    ArrowLeft,
    Building2,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Home,
    Menu,
    Sparkles,
    TrendingUp,
    Users,
    Volume2,
    VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type PublicStatus = {
    status: 'success';
    timestamp: string;
    departments: Array<{
        departmentId: number;
        departmentName: string;
        services: Array<{
            serviceId: number;
            serviceName: string;
            prefix: string;
            nowServing: string | null;
            nowServingCallId: number | null;
            waitingTickets: string[];
            totalWaiting: number;
            totalServed: number;
        }>;
    }>;
};

type BrandingSettings = {
    appName?: string | null;
    logoUrl?: string | null;
    faviconUrl?: string | null;
    ticketHeaderLine1?: string | null;
    ticketHeaderLine2?: string | null;
    footerText?: string | null;
};

type Theme = 'light' | 'dark';

export default function PublicQueueIndex() {
    const [data, setData] = useState<PublicStatus | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [branding, setBranding] = useState<BrandingSettings | null>(null);

    const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
    const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [menuOpen, setMenuOpen] = useState(false);

    const [audioEnabled, setAudioEnabled] = useState(false);
    const [showWelcomeScreen, setShowWelcomeScreen] = useState(true);

    const [theme, setTheme] = useState<Theme>('dark');
    const [currentTime, setCurrentTime] = useState('');

    const lastAnnouncedCallIds = useRef<Map<number, number>>(new Map());
    const isInitialAnnouncement = useRef(false);
    const voiceQueueRef = useRef<string[]>([]);
    const isVoicePlayingRef = useRef(false);
    const audioInitializedRef = useRef(false);
    const audioContextRef = useRef<AudioContext | null>(null);

    const ITEMS_PER_PAGE = 10;

    const totalWaiting = useMemo(() => {
        if (!data) return 0;
        return data.departments.reduce(
            (acc, d) =>
                acc +
                d.services.reduce((sAcc, s) => sAcc + (s.totalWaiting || 0), 0),
            0,
        );
    }, [data]);

    const selectedDepartment = useMemo(() => {
        if (!data || selectedDepartmentId == null) return null;
        return data.departments.find((d) => d.departmentId === selectedDepartmentId) || null;
    }, [data, selectedDepartmentId]);

    const selectedService = useMemo(() => {
        if (!selectedDepartment || selectedServiceId == null) return null;
        return selectedDepartment.services.find((s) => s.serviceId === selectedServiceId) || null;
    }, [selectedDepartment, selectedServiceId]);

    useEffect(() => {
        const updateTime = () => setCurrentTime(formatManilaTime(new Date()));
        updateTime();
        const interval = window.setInterval(updateTime, 1000);
        return () => window.clearInterval(interval);
    }, []);

    useEffect(() => {
        const storedTheme = window.localStorage.getItem('optiqueue-theme') as Theme | null;
        const nextTheme: Theme = storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : 'dark';
        setTheme(nextTheme);

        const dismissed = window.localStorage.getItem('optiqueue-public-queue-welcome-dismissed');
        if (dismissed === '1') setShowWelcomeScreen(false);

        const storedAudio = window.localStorage.getItem('optiqueue-public-queue-audio');
        if (storedAudio === '1') {
            setAudioEnabled(true);
            audioInitializedRef.current = true;
        }
    }, []);

    const toggleTheme = () => {
        const next: Theme = theme === 'light' ? 'dark' : 'light';
        setTheme(next);
        window.localStorage.setItem('optiqueue-theme', next);
    };

    const playVoiceMessage = useCallback((message: string) => {
        return new Promise<void>((resolve) => {
            const synth = window.speechSynthesis;
            if (!synth) return resolve();
            try {
                synth.cancel();
            } catch {
            }
            const utterance = new SpeechSynthesisUtterance(message);
            utterance.rate = 0.95;
            utterance.pitch = 1;
            utterance.volume = 1;
            utterance.onend = () => resolve();
            utterance.onerror = () => resolve();
            synth.speak(utterance);
        });
    }, []);

    const playNextVoice = useCallback(async () => {
        if (isVoicePlayingRef.current) return;
        const next = voiceQueueRef.current.shift();
        if (!next) return;
        isVoicePlayingRef.current = true;
        try {
            await playVoiceMessage(next);
        } finally {
            isVoicePlayingRef.current = false;
            if (voiceQueueRef.current.length > 0) void playNextVoice();
        }
    }, [playVoiceMessage]);

    const initializeAudioFromUserGesture = useCallback(() => {
        try {
            if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
            }
            if (audioContextRef.current.state === 'suspended') {
                void audioContextRef.current.resume();
            }
            const buffer = audioContextRef.current.createBuffer(1, 1, 22050);
            const source = audioContextRef.current.createBufferSource();
            source.buffer = buffer;
            source.connect(audioContextRef.current.destination);
            source.start(0);
        } catch {
        }

        if (audioInitializedRef.current) {
            setAudioEnabled(true);
            window.localStorage.setItem('optiqueue-public-queue-audio', '1');
            return true;
        }

        audioInitializedRef.current = true;
        setAudioEnabled(true);
        window.localStorage.setItem('optiqueue-public-queue-audio', '1');
        void playVoiceMessage('Audio enabled');
        return true;
    }, [playVoiceMessage]);

    useEffect(() => {
        if (!selectedDepartment || !audioEnabled || !audioInitializedRef.current) return;
        const servicesWithTickets = selectedDepartment.services.filter((s) => s.nowServing && s.nowServingCallId);
        if (servicesWithTickets.length === 0) return;

        if (!isInitialAnnouncement.current) {
            isInitialAnnouncement.current = true;
            servicesWithTickets.forEach((service) => {
                if (service.nowServing && service.nowServingCallId) {
                    lastAnnouncedCallIds.current.set(service.serviceId, service.nowServingCallId);
                    voiceQueueRef.current.push(`Now serving ticket ${service.nowServing} at ${service.serviceName}`);
                }
            });
            void playNextVoice();
            return;
        }

        servicesWithTickets.forEach((service) => {
            if (!service.nowServing || !service.nowServingCallId) return;
            const lastCallId = lastAnnouncedCallIds.current.get(service.serviceId);
            if (lastCallId !== service.nowServingCallId) {
                lastAnnouncedCallIds.current.set(service.serviceId, service.nowServingCallId);
                voiceQueueRef.current.push(`Now serving ticket ${service.nowServing} at ${service.serviceName}`);
            }
        });

        void playNextVoice();
    }, [audioEnabled, playNextVoice, selectedDepartment]);

    const resetAnnouncements = () => {
        lastAnnouncedCallIds.current.clear();
        isInitialAnnouncement.current = false;
        voiceQueueRef.current = [];
        isVoicePlayingRef.current = false;
        try {
            window.speechSynthesis?.cancel?.();
        } catch {
        }
    };

    const handleDepartmentSelect = (deptId: number) => {
        setSelectedDepartmentId(deptId);
        setSelectedServiceId(null);
        setCurrentPage(1);
        setMenuOpen(false);
        resetAnnouncements();
    };

    const handleServiceSelect = (serviceId: number) => {
        setSelectedServiceId(serviceId);
        setCurrentPage(1);
    };

    const handleBack = () => {
        if (selectedServiceId != null) {
            setSelectedServiceId(null);
            setCurrentPage(1);
        } else {
            setSelectedDepartmentId(null);
            resetAnnouncements();
        }
    };

    const handleAudioToggle = () => {
        if (!audioEnabled) {
            initializeAudioFromUserGesture();
        } else {
            setAudioEnabled(false);
            window.localStorage.setItem('optiqueue-public-queue-audio', '0');
            try {
                window.speechSynthesis?.cancel?.();
            } catch {
            }
        }
    };

    const handleEnterSite = (enableAudio: boolean) => {
        if (enableAudio) initializeAudioFromUserGesture();
        setShowWelcomeScreen(false);
        window.localStorage.setItem('optiqueue-public-queue-welcome-dismissed', '1');
    };

    useEffect(() => {
        let cancelled = false;
        const loadBranding = async () => {
            try {
                const res = await axios.get<{ settings: BrandingSettings }>('/api/settings/login', {
                    headers: { 'Cache-Control': 'no-store' },
                });
                if (cancelled) return;
                setBranding(res.data?.settings ?? null);
            } catch {
                if (cancelled) return;
                setBranding(null);
            }
        };
        void loadBranding();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        let mounted = true;
        let timer: number | undefined;

        const fetchStatus = async () => {
            try {
                const res = await axios.get<PublicStatus>(
                    '/api/queue/public-status',
                    { headers: { 'Cache-Control': 'no-store' } },
                );
                if (!mounted) return;
                setData(res.data);
                setError(null);
            } catch (e: any) {
                if (!mounted) return;
                setError(e?.message ?? 'Failed to load queue status');
            } finally {
                if (!mounted) return;
                setLoading(false);
                timer = window.setTimeout(fetchStatus, 3000);
            }
        };

        fetchStatus();

        return () => {
            mounted = false;
            if (timer) window.clearTimeout(timer);
        };
    }, []);

    const totalPages = selectedService ? Math.ceil(selectedService.waitingTickets.length / ITEMS_PER_PAGE) : 0;
    const currentTickets = selectedService
        ? selectedService.waitingTickets.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)
        : [];

    const appName = branding?.appName?.trim() || 'OptiQueue';
    const subtitle = (branding?.ticketHeaderLine1 || branding?.ticketHeaderLine2 || '').toString().trim();

    return (
        <div className={cn('flex min-h-screen flex-col bg-slate-50 text-slate-900', theme === 'dark' && 'dark')}>
            <Head title="Public Queue" />

            <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 dark:text-slate-50">
                {showWelcomeScreen ? (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/95 p-6 backdrop-blur-md dark:bg-slate-950/95">
                        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                            <div className="mb-8 text-center">
                                <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-indigo-500 to-purple-600">
                                    {branding?.logoUrl ? (
                                        <img src={branding.logoUrl} alt={appName} className="h-12 w-12 object-contain" />
                                    ) : (
                                        <Sparkles className="h-10 w-10 text-white" />
                                    )}
                                </div>
                                <h1 className="mb-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                                    {appName} Display
                                </h1>
                                {subtitle ? (
                                    <p className="text-sm text-slate-600 dark:text-slate-400">
                                        {subtitle}
                                    </p>
                                ) : null}
                            </div>

                            <div className="mb-8 space-y-4">
                                <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/40">
                                    <div className="flex items-start gap-3">
                                        <Volume2 className="mt-0.5 h-6 w-6 flex-shrink-0 text-indigo-600 dark:text-indigo-400" />
                                        <div>
                                            <h3 className="mb-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                                                Audio Announcements
                                            </h3>
                                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                                Enable audio to hear real-time ticket updates
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/40">
                                    <div className="flex items-start gap-3">
                                        <TrendingUp className="mt-0.5 h-6 w-6 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                                        <div>
                                            <h3 className="mb-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                                                Live Updates
                                            </h3>
                                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                                Queue status updates automatically every 3 seconds
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <button
                                    onClick={() => handleEnterSite(true)}
                                    type="button"
                                    className="w-full touch-manipulation rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 py-4 text-lg font-bold text-white shadow-lg transition-all hover:from-indigo-600 hover:to-purple-700 active:from-indigo-700 active:to-purple-800"
                                    style={{ WebkitTapHighlightColor: 'transparent' }}
                                >
                                    <Volume2 className="-mt-1 mr-2 inline-block h-5 w-5" />
                                    Enable Audio &amp; Continue
                                </button>

                                <button
                                    onClick={() => handleEnterSite(false)}
                                    type="button"
                                    className="w-full touch-manipulation rounded-xl bg-slate-100 py-3 font-semibold text-slate-700 transition-all hover:bg-slate-200 active:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:active:bg-slate-600"
                                    style={{ WebkitTapHighlightColor: 'transparent' }}
                                >
                                    Continue Without Audio
                                </button>
                            </div>

                            <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-500">
                                Audio requires permission on mobile devices
                            </p>
                        </div>
                    </div>
                ) : null}

                <header className="relative border-b border-slate-200/80 bg-white/90 backdrop-blur-sm dark:border-slate-800/80 dark:bg-slate-950/95">
                    <div className="mx-auto max-w-md px-4 py-2 lg:max-w-7xl">
                        <div className="flex items-center justify-between gap-3">
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                                {selectedDepartment ? (
                                    <button
                                        onClick={handleBack}
                                        type="button"
                                        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                                    >
                                        <ArrowLeft className="h-4 w-4" />
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => setMenuOpen((v) => !v)}
                                        type="button"
                                        className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                                    >
                                        <Menu className="h-4 w-4" />
                                    </button>
                                )}

                                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-indigo-500 to-purple-600">
                                    {branding?.logoUrl ? (
                                        <img src={branding.logoUrl} alt={appName} className="h-6 w-6 object-contain" />
                                    ) : (
                                        <Sparkles className="h-4 w-4 text-white" />
                                    )}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <h1 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-50">
                                        {selectedService
                                            ? selectedService.serviceName
                                            : selectedDepartment
                                                ? selectedDepartment.departmentName
                                                : `${appName} Queue`}
                                    </h1>
                                    {subtitle ? (
                                        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                                            {subtitle}
                                        </p>
                                    ) : null}
                                </div>
                            </div>

                            <div className="hidden items-center gap-2 rounded-xl bg-slate-100 px-3 py-1.5 lg:flex dark:bg-slate-800">
                                <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                                <span className="font-mono text-sm font-bold text-slate-700 dark:text-slate-200">
                                    {currentTime}
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={toggleTheme}
                                    className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-[10px] font-semibold text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                >
                                    <span className={cn('h-3.5 w-3.5 rounded-full bg-gradient-to-br', theme === 'light' ? 'from-yellow-300 to-amber-400' : 'from-slate-400 to-slate-200')} />
                                    <span className="hidden sm:inline">
                                        {theme === 'light' ? 'Light' : 'Dark'}
                                    </span>
                                </button>

                                <button
                                    onClick={handleAudioToggle}
                                    type="button"
                                    className={cn(
                                        'flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[10px] font-semibold transition',
                                        audioEnabled
                                            ? 'border-emerald-300 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:border-emerald-500 dark:bg-emerald-700/40 dark:text-emerald-100 dark:hover:bg-emerald-600/60'
                                            : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700',
                                    )}
                                >
                                    {audioEnabled ? (
                                        <>
                                            <Volume2 className="h-3.5 w-3.5" />
                                            <span className="hidden sm:inline">Audio ON</span>
                                        </>
                                    ) : (
                                        <>
                                            <VolumeX className="h-3.5 w-3.5" />
                                            <span className="hidden sm:inline">Audio OFF</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>

                    {menuOpen && !selectedDepartment ? (
                        <div className="absolute left-0 right-0 top-full z-50 border-b border-slate-200 bg-white/90 backdrop-blur-sm shadow-lg dark:border-slate-800 dark:bg-slate-950/95">
                            <div className="mx-auto max-w-md px-4 py-2 lg:max-w-7xl">
                                <a
                                    href="/student/dashboard"
                                    className="flex w-full items-center gap-3 rounded-xl bg-white px-4 py-3 text-left text-sm text-slate-800 shadow-sm transition hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                                >
                                    <Home className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                                    <div>
                                        <p className="font-semibold">Student Dashboard</p>
                                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                            Return to student dashboard
                                        </p>
                                    </div>
                                </a>
                            </div>
                        </div>
                    ) : null}
                </header>

                <main className="flex-1 overflow-y-auto">
                    <div className="mx-auto max-w-md px-4 py-4 lg:max-w-7xl lg:px-8 lg:py-8">
                        {loading ? (
                            <div className="flex min-h-[60vh] items-center justify-center">
                                <div className="flex flex-col items-center gap-4">
                                    <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600 dark:border-slate-800 dark:border-t-indigo-400" />
                                    <p className="text-base text-slate-600 dark:text-slate-400">
                                        Loading queue status...
                                    </p>
                                </div>
                            </div>
                        ) : error ? (
                            <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
                                {error}
                            </div>
                        ) : !data || data.departments.length === 0 ? (
                            <div className="py-16 text-center">
                                <Users className="mx-auto mb-3 h-12 w-12 text-slate-400 lg:h-16 lg:w-16 dark:text-slate-600" />
                                <p className="text-base text-slate-500 lg:text-xl dark:text-slate-400">
                                    No departments available
                                </p>
                            </div>
                        ) : !selectedDepartment ? (
                            <div>
                                <div className="mb-5 text-center lg:mb-8">
                                    <h2 className="mb-1 text-xl font-bold text-slate-900 lg:mb-2 lg:text-4xl dark:text-slate-100">
                                        Select a Department
                                    </h2>
                                    <p className="text-xs text-slate-600 lg:text-base dark:text-slate-400">
                                        Choose a department to view its queue status
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-6 xl:grid-cols-3">
                                    {data.departments.map((dept) => {
                                        const deptWaiting = dept.services.reduce((sum, s) => sum + s.totalWaiting, 0);
                                        const deptServed = dept.services.reduce((sum, s) => sum + s.totalServed, 0);
                                        return (
                                            <button
                                                key={dept.departmentId}
                                                onClick={() => handleDepartmentSelect(dept.departmentId)}
                                                className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:border-indigo-300 hover:shadow-md lg:rounded-3xl lg:p-6 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                                                type="button"
                                            >
                                                <div className="mb-3 flex items-start gap-3 lg:mb-4 lg:gap-4">
                                                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 lg:h-14 lg:w-14 dark:border-indigo-900/40 dark:bg-indigo-950/40">
                                                        <Building2 className="h-5 w-5 text-indigo-600 lg:h-7 lg:w-7 dark:text-indigo-400" />
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <h3 className="mb-0.5 text-base font-bold text-slate-900 lg:mb-1 lg:text-2xl dark:text-slate-100">
                                                            {dept.departmentName}
                                                        </h3>
                                                        <p className="text-[10px] text-slate-500 lg:text-sm dark:text-slate-400">
                                                            {dept.services.length} {dept.services.length === 1 ? 'Service' : 'Services'}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between border-t border-slate-200 pt-3 lg:pt-4 dark:border-slate-800">
                                                    <div className="flex items-center gap-1.5 text-emerald-600 lg:gap-2 dark:text-emerald-400">
                                                        <CheckCircle2 className="h-3.5 w-3.5 lg:h-5 lg:w-5" />
                                                        <span className="text-xs font-semibold lg:text-base">
                                                            {deptServed} Served
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-amber-600 lg:gap-2 dark:text-amber-400">
                                                        <Users className="h-3.5 w-3.5 lg:h-5 lg:w-5" />
                                                        <span className="text-xs font-semibold lg:text-base">
                                                            {deptWaiting} Waiting
                                                        </span>
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : !selectedService ? (
                            <div>
                                <div className="mb-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm lg:mb-6 lg:rounded-3xl lg:px-6 lg:py-5 dark:border-slate-800 dark:bg-slate-900">
                                    <p className="mb-0.5 text-[10px] text-slate-500 lg:mb-1 lg:text-xs dark:text-slate-400">
                                        Viewing Department
                                    </p>
                                    <h2 className="mb-2 text-lg font-bold text-slate-900 lg:mb-3 lg:text-3xl dark:text-slate-100">
                                        {selectedDepartment.departmentName}
                                    </h2>

                                    <div className="flex items-center gap-3 text-xs lg:gap-5 lg:text-base">
                                        <div className="flex items-center gap-1.5 text-emerald-600 lg:gap-2 dark:text-emerald-400">
                                            <CheckCircle2 className="h-3.5 w-3.5 lg:h-5 lg:w-5" />
                                            <span className="font-semibold">
                                                {selectedDepartment.services.reduce((sum, s) => sum + s.totalServed, 0)} Served
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-amber-600 lg:gap-2 dark:text-amber-400">
                                            <Users className="h-3.5 w-3.5 lg:h-5 lg:w-5" />
                                            <span className="font-semibold">
                                                {selectedDepartment.services.reduce((sum, s) => sum + s.totalWaiting, 0)} Waiting
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6 xl:grid-cols-3">
                                    {selectedDepartment.services.map((service) => (
                                        <button
                                            key={service.serviceId}
                                            onClick={() => handleServiceSelect(service.serviceId)}
                                            className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:border-indigo-300 hover:shadow-md lg:rounded-3xl lg:p-6 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                                            type="button"
                                        >
                                            <div className="mb-3 border-b border-slate-200 pb-3 lg:mb-4 lg:pb-4 dark:border-slate-800">
                                                <h3 className="mb-2 text-base font-bold text-slate-900 lg:text-xl dark:text-slate-100">
                                                    {service.serviceName}
                                                </h3>
                                                <div className="flex items-center gap-3 text-[10px] lg:gap-4 lg:text-sm">
                                                    <span className="flex items-center gap-1 text-emerald-600 lg:gap-1.5 dark:text-emerald-400">
                                                        <CheckCircle2 className="h-3 w-3 lg:h-4 lg:w-4" />
                                                        Served: {service.totalServed}
                                                    </span>
                                                    <span className="flex items-center gap-1 text-amber-600 lg:gap-1.5 dark:text-amber-400">
                                                        <Users className="h-3 w-3 lg:h-4 lg:w-4" />
                                                        Waiting: {service.totalWaiting}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="mb-3 lg:mb-4">
                                                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 lg:mb-2 lg:text-xs dark:text-slate-500">
                                                    Now Serving
                                                </p>
                                                {service.nowServing ? (
                                                    <div className="rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 px-3 py-2.5 text-center shadow-lg shadow-emerald-500/20 lg:rounded-2xl lg:px-4 lg:py-4">
                                                        <p className="text-2xl font-black tracking-wider text-white lg:text-4xl">
                                                            {service.nowServing}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center lg:rounded-2xl lg:px-4 lg:py-3 dark:border-slate-800 dark:bg-slate-900">
                                                        <p className="text-xs font-medium text-slate-500 lg:text-sm dark:text-slate-500">
                                                            No one being served
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            <div>
                                                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 lg:mb-2 lg:text-xs dark:text-slate-500">
                                                    Next in Queue
                                                </p>
                                                {service.waitingTickets.length > 0 ? (
                                                    <div className="flex flex-wrap gap-1.5 lg:gap-2">
                                                        {service.waitingTickets.slice(0, 6).map((ticket, idx) => (
                                                            <span
                                                                key={`${service.serviceId}-${ticket}-${idx}`}
                                                                className={cn(
                                                                    'rounded-lg px-2.5 py-1 text-xs font-bold lg:rounded-xl lg:px-3 lg:py-1.5 lg:text-sm',
                                                                    idx === 0
                                                                        ? 'border border-amber-200 bg-amber-100 text-amber-700 shadow-sm ring-2 ring-amber-500/20 dark:border-amber-900/40 dark:bg-amber-950/40 dark:text-amber-300'
                                                                        : 'border border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300',
                                                                )}
                                                            >
                                                                {ticket}
                                                            </span>
                                                        ))}
                                                        {service.waitingTickets.length > 6 ? (
                                                            <span className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-500 lg:rounded-xl lg:px-3 lg:py-1.5 lg:text-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                                                                +{service.waitingTickets.length - 6}
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                ) : (
                                                    <p className="py-1.5 text-xs text-slate-500 lg:py-2 lg:text-sm dark:text-slate-500">
                                                        No tickets waiting
                                                    </p>
                                                )}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-6 lg:space-y-8">
                                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:rounded-3xl lg:p-8 dark:border-slate-800 dark:bg-slate-900">
                                    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                                        <div>
                                            <h2 className="text-2xl font-bold text-slate-900 lg:text-4xl dark:text-slate-100">
                                                {selectedService.serviceName}
                                            </h2>
                                            <p className="mt-1 text-sm text-slate-500 lg:text-base dark:text-slate-400">
                                                Detailed queue status and ticket list
                                            </p>
                                        </div>
                                        <div className="flex gap-4">
                                            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                                                <CheckCircle2 className="h-5 w-5 lg:h-6 lg:w-6" />
                                                <div className="text-sm lg:text-base">
                                                    <p className="font-bold">{selectedService.totalServed}</p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-500">
                                                        Served
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="h-10 w-px bg-slate-200 dark:bg-slate-800" />
                                            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                                                <Users className="h-5 w-5 lg:h-6 lg:w-6" />
                                                <div className="text-sm lg:text-base">
                                                    <p className="font-bold">{selectedService.totalWaiting}</p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-500">
                                                        Waiting
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid gap-6 lg:grid-cols-2">
                                    <div className="flex flex-col rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-6 shadow-sm lg:rounded-3xl lg:p-8 dark:border-indigo-900/40 dark:from-indigo-950/20 dark:to-slate-900">
                                        <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-indigo-600 lg:text-base dark:text-indigo-400">
                                            Now Serving
                                        </h3>
                                        <div className="flex flex-1 items-center justify-center py-4">
                                            {selectedService.nowServing ? (
                                                <div className="w-full text-center">
                                                    <div className="mx-auto inline-block rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 px-8 py-6 shadow-xl shadow-indigo-500/20 lg:rounded-3xl lg:px-12 lg:py-10">
                                                        <p className="text-5xl font-black tracking-widest text-white lg:text-7xl">
                                                            {selectedService.nowServing}
                                                        </p>
                                                    </div>
                                                    <p className="mt-4 text-sm font-medium text-indigo-600 dark:text-indigo-400">
                                                        Please proceed to the counter
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="text-center">
                                                    <p className="text-lg font-medium text-slate-400 dark:text-slate-500">
                                                        Waiting for next ticket...
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:rounded-3xl lg:p-8 dark:border-slate-800 dark:bg-slate-900">
                                        <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500 lg:text-base dark:text-slate-500">
                                            Waiting List
                                        </h3>

                                        {currentTickets.length > 0 ? (
                                            <div className="flex-1">
                                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:gap-4">
                                                    {currentTickets.map((ticket, idx) => (
                                                        <div
                                                            key={`${ticket}-${idx}`}
                                                            className={cn(
                                                                'flex items-center justify-between rounded-xl border px-4 py-3',
                                                                idx === 0 && currentPage === 1
                                                                    ? 'border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20'
                                                                    : 'border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50',
                                                            )}
                                                        >
                                                            <span
                                                                className={cn(
                                                                    'text-lg font-bold',
                                                                    idx === 0 && currentPage === 1
                                                                        ? 'text-amber-700 dark:text-amber-400'
                                                                        : 'text-slate-700 dark:text-slate-300',
                                                                )}
                                                            >
                                                                {ticket}
                                                            </span>
                                                            {idx === 0 && currentPage === 1 ? (
                                                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                                                                    Next
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex flex-1 items-center justify-center py-12 text-center">
                                                <div>
                                                    <Users className="mx-auto mb-3 h-10 w-10 text-slate-300 dark:text-slate-700" />
                                                    <p className="text-slate-500 dark:text-slate-400">
                                                        No tickets in queue
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        {totalPages > 1 ? (
                                            <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                                                <button
                                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                                    disabled={currentPage === 1}
                                                    type="button"
                                                    className="flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                                                >
                                                    <ChevronLeft className="h-5 w-5" />
                                                </button>
                                                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                                    Page {currentPage} of {totalPages}
                                                </span>
                                                <button
                                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                                    disabled={currentPage === totalPages}
                                                    type="button"
                                                    className="flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                                                >
                                                    <ChevronRight className="h-5 w-5" />
                                                </button>
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="mt-5 text-center lg:mt-8">
                            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-[11px] text-slate-600 shadow-sm lg:px-6 lg:py-3 lg:text-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                                <TrendingUp className="h-3.5 w-3.5 text-indigo-600 lg:h-4 lg:w-4 dark:text-indigo-400" />
                                <span>Updates every 3 seconds</span>
                            </div>
                        </div>
                    </div>
                </main>

                <footer className="mt-auto border-t border-slate-200/80 bg-white/80 backdrop-blur-sm dark:border-slate-800/80 dark:bg-slate-900/80">
                    <div className="mx-auto max-w-md px-4 py-4 text-center lg:max-w-7xl lg:px-8 lg:py-6">
                        <div className="mb-2 lg:mb-3">
                            <h3 className="mb-0.5 text-sm font-bold text-indigo-600 lg:mb-1 lg:text-lg dark:text-indigo-400">
                                {appName}
                            </h3>
                        </div>
                        <div className="border-t border-slate-200 pt-2 lg:pt-3 dark:border-slate-800">
                            <p className="text-[9px] text-slate-500 lg:text-xs dark:text-slate-500">
                                {branding?.footerText?.trim()
                                    ? branding.footerText
                                    : `© ${new Date().getFullYear()} ${appName}. All rights reserved.`}
                            </p>
                        </div>
                    </div>
                </footer>
            </div>
        </div>
    );
}
