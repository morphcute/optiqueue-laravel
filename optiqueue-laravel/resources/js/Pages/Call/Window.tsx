import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import TransferModal from '@/Components/Call/TransferModal';
import { Head, usePage } from '@inertiajs/react';
import axios from 'axios';
import {
    Activity,
    ArrowRight,
    ArrowRightLeft,
    Award,
    BarChart3,
    Bell,
    ClipboardList,
    Clock,
    Coffee,
    History,
    List,
    PhoneCall,
    Play,
    Repeat2,
    RotateCcw,
    Search,
    Sparkles,
    Square,
    Timer,
    UserX,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

type CallResult =
    | {
          status: 'success';
          queueid: number;
          TicketNumber: string;
          Prefix: string;
          FullTicketNumber: string;
          EffectiveServiceID: number;
          message: string;
      }
    | { status: 'empty' }
    | { status: 'retry' }
    | { status: 'error'; message: string };

type AssignedService = { id: number; name: string; queueCount: number };

type QueueStatsResponse =
    | {
          status: 'success';
          totalQueue: number;
          served: number;
          avgServiceTime: number;
          nextTickets: string[];
          throughputHistory: Array<{ time: string; count: number }>;
      }
    | { status: 'error'; message: string };

type BreakStatusResponse =
    | {
          status: 'success';
          isOnBreak: boolean;
          breakStartTime?: string | null;
          breakEndTime?: string | null;
          breakReason?: string | null;
      }
    | { status: 'error'; message: string };

type Department = { id: number; name: string };
type Service = { ServiceID: number; Name: string; Prefix?: string | null };
type CounterRow = { id: number; name: string };
type SearchedTicket = {
    QueueID: number;
    TicketNumber: string;
    ServiceName: string;
    DepartmentName: string;
    ServiceID: number;
};

function formatHms(totalSeconds: number) {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatAvgTime(seconds: number, servedCount: number = 0) {
    if (!seconds || seconds <= 0 || servedCount === 0) return 'No data';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    if (mins === 0) return `${secs}s`;
    if (secs === 0) return `${mins}m`;
    return `${mins}m ${secs}s`;
}

function formatMmSs(seconds: number) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function CallWindow() {
    const page: any = usePage();
    const user = page.props.auth?.user;

    const search = typeof window !== 'undefined' ? window.location.search : '';
    const params =
        typeof window !== 'undefined' ? new URLSearchParams(search) : null;

    const usersID =
        Number(params?.get('userid') ?? '') || Number(user?.id ?? 0) || 0;

    const urlCounterId = Number(params?.get('counterid') ?? '') || 0;
    const assignedCounterId = Number(user?.assigned_counter_id ?? 0) || 0;
    const [counterId, setCounterId] = useState<number>(
        urlCounterId || assignedCounterId || 0,
    );

    const initialServiceId = params?.get('serviceid') ?? null;
    const [selectedService, setSelectedService] = useState<string | null>(
        initialServiceId,
    );

    const [autoRefresh, setAutoRefresh] = useState(true);
    const [assignedServices, setAssignedServices] = useState<AssignedService[]>(
        [],
    );

    const [stats, setStats] = useState<Extract<
        QueueStatsResponse,
        { status: 'success' }
    > | null>(null);

    const [error, setError] = useState<string | null>(null);
    const [info, setInfo] = useState<string | null>(null);

    const [lastCall, setLastCall] = useState<Extract<
        CallResult,
        { status: 'success' }
    > | null>(null);

    const [recentTickets, setRecentTickets] = useState<
        Array<{ number: string; time: string; timestamp: number }>
    >([]);

    const [sessionTime, setSessionTime] = useState(0);

    const [counters, setCounters] = useState<CounterRow[]>([]);
    const [loadingCounters, setLoadingCounters] = useState(false);

    const [isOnBreak, setIsOnBreak] = useState(false);
    const [breakStartTime, setBreakStartTime] = useState<Date | null>(null);
    const [breakEndTime, setBreakEndTime] = useState<Date | null>(null);
    const [breakReason, setBreakReason] = useState('');
    const [breakDuration, setBreakDuration] = useState<string>('10');
    const [breakRemaining, setBreakRemaining] = useState<string>('');
    const [breakProgress, setBreakProgress] = useState(100);
    const [breakLoading, setBreakLoading] = useState(false);
    const [isStartingBreak, setIsStartingBreak] = useState(false);
    const [isBreakReasonFocused, setIsBreakReasonFocused] = useState(false);

    const [times, setTimes] = useState(3);
    const [pulseAnimation, setPulseAnimation] = useState(false);
    const [isCallingTicket, setIsCallingTicket] = useState(false);
    const [callStartTime, setCallStartTime] = useState<number | null>(null);
    const [elapsedTime, setElapsedTime] = useState('00:00');

    const [searchInput, setSearchInput] = useState('');
    const [searchLoading, setSearchLoading] = useState(false);
    const [searchedTicket, setSearchedTicket] = useState<SearchedTicket | null>(
        null,
    );
    const [showSearchTransferModal, setShowSearchTransferModal] =
        useState(false);

    const [showTransferModal, setShowTransferModal] = useState(false);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [branding, setBranding] = useState<{appName?: string; logoUrl?: string; faviconUrl?: string}>({});

    const counterName = useMemo(() => {
        if (!counterId) return 'Counter';
        const match = counters.find((c) => c.id === counterId);
        return match?.name ?? `Counter ${counterId}`;
    }, [counterId, counters]);

    const ticketsPerMinute = useMemo(() => {
        if (!stats || sessionTime === 0) return 0;
        return Math.round((stats.served / (sessionTime / 60)) * 10) / 10;
    }, [stats, sessionTime]);

    useEffect(() => {
        const interval = setInterval(() => {
            setSessionTime((prev) => prev + 1);
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (!callStartTime || !lastCall) {
            setElapsedTime('00:00');
            return;
        }

        const interval = setInterval(() => {
            const diffSeconds = Math.max(
                0,
                Math.floor((Date.now() - callStartTime) / 1000),
            );
            setElapsedTime(formatMmSs(diffSeconds));
        }, 1000);

        return () => clearInterval(interval);
    }, [callStartTime, lastCall]);

    useEffect(() => {
        const interval = setInterval(() => {
            setRecentTickets((prev) =>
                prev.map((t) => {
                    const elapsed = Math.floor(
                        (Date.now() - t.timestamp) / 1000,
                    );
                    const mins = Math.floor(elapsed / 60);
                    const secs = elapsed % 60;
                    if (mins === 0) {
                        return {
                            ...t,
                            time: secs < 10 ? 'just now' : `${secs}s ago`,
                        };
                    }
                    return { ...t, time: `${mins}m ago` };
                }),
            );
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (!breakEndTime || !isOnBreak) {
            setBreakRemaining('');
            setBreakProgress(100);
            return;
        }

        const interval = setInterval(() => {
            const now = Date.now();
            const diff = breakEndTime.getTime() - Date.now();
            if (diff <= 0) {
                setBreakRemaining('');
                setBreakProgress(0);
                return;
            }
            const totalSeconds = Math.floor(diff / 1000);
            const mins = Math.floor(totalSeconds / 60);
            const secs = totalSeconds % 60;
            setBreakRemaining(`${mins}:${String(secs).padStart(2, '0')}`);

            const durationFromState =
                Math.max(1, Number.parseInt(breakDuration || '10', 10)) *
                60 *
                1000;
            const inferredStart =
                breakStartTime?.getTime() ??
                (breakEndTime.getTime() - durationFromState);
            const totalDuration = Math.max(
                1,
                breakEndTime.getTime() - inferredStart,
            );
            const elapsed = Math.max(0, totalDuration - diff);
            setBreakProgress(Math.max(0, 100 - (elapsed / totalDuration) * 100));
        }, 1000);

        return () => clearInterval(interval);
    }, [breakDuration, breakEndTime, breakStartTime, isOnBreak]);

    // Clear any cached break reason on component mount
    useEffect(() => {
        // Clear all break-related localStorage items
        localStorage.removeItem('optiqueue:break:reason');
        localStorage.removeItem('optiqueue:break:updated');
        // Clear any other potential break-related keys
        Object.keys(localStorage).forEach(key => {
            if (key.includes('break') && key.includes('reason')) {
                localStorage.removeItem(key);
            }
        });
        setBreakReason('');
    }, []);

    // Clear break reason when counter changes
    useEffect(() => {
        localStorage.removeItem('optiqueue:break:reason');
        setBreakReason('');
    }, [counterId]);

    useEffect(() => {
        if (counterId) return;
        if ((user?.role ?? '') !== 'Administrator') return;

        setLoadingCounters(true);
        axios
            .get('/api/counters')
            .then((res) => {
                const rows = (res.data?.counters ?? []).map((c: any) => ({
                    id: Number(c.id),
                    name: String(c.name),
                }));
                setCounters(rows);
            })
            .catch(() => {})
            .finally(() => setLoadingCounters(false));
    }, [counterId, user?.role]);

    // Load branding settings
    useEffect(() => {
        const loadBranding = async () => {
            try {
                const res = await axios.get<{ settings: any }>('/api/settings/login');
                if (res.data?.settings) {
                    setBranding({
                        appName: res.data.settings.appName,
                        logoUrl: res.data.settings.logoUrl,
                        faviconUrl: res.data.settings.faviconUrl,
                    });
                    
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

    // Clear break reason when break ends (transition from onBreak to not onBreak)
    useEffect(() => {
        if (!isOnBreak) {
            setBreakReason('');
        }
    }, [isOnBreak]);

    useEffect(() => {
        if (counterId) return;
        if (!assignedCounterId) return;
        setCounterId(assignedCounterId);
    }, [assignedCounterId, counterId]);

    useEffect(() => {
        if (!counterId) return;
        if (typeof window === 'undefined') return;

        const sp = new URLSearchParams(window.location.search);
        sp.set('userid', String(usersID));
        sp.set('counterid', String(counterId));
        if (selectedService) sp.set('serviceid', String(selectedService));
        else sp.delete('serviceid');

        const next = `${window.location.pathname}?${sp.toString()}`;
        window.history.replaceState({}, '', next);
    }, [counterId, selectedService, usersID]);

    const baseTransport = useMemo<'sse' | 'polling'>(() => {
        const raw = String(
            (import.meta as any).env?.VITE_COUNTER_TRANSPORT ?? '',
        ).toLowerCase();
        if (raw === 'sse' || raw === 'polling') return raw;
        return (import.meta as any).env?.PROD ? 'polling' : 'sse';
    }, []);

    const [transport, setTransport] = useState<'sse' | 'polling'>(baseTransport);

    const esRef = useRef<EventSource | null>(null);

    useEffect(() => {
        setError(null);
        setInfo(null);
        if (!counterId) return;
        if (!autoRefresh) {
            esRef.current?.close();
            esRef.current = null;
            return;
        }

        if (transport === 'sse') {
            let cancelled = false;
            let failures = 0;
            let lastFailureAt = 0;

            const connect = () => {
                if (cancelled) return;
                esRef.current?.close();

                const url = `/api/counters/${counterId}/sse${
                    selectedService ? `?serviceId=${selectedService}` : ''
                }`;

                const es = new EventSource(url);
                esRef.current = es;

                es.addEventListener('break_status', (e: MessageEvent) => {
                    try {
                        const data: BreakStatusResponse = JSON.parse(e.data);
                        if (data.status !== 'success') return;
                        setIsOnBreak(Boolean(data.isOnBreak));
                        setBreakStartTime(
                            data.breakStartTime ? new Date(data.breakStartTime) : null,
                        );
                        setBreakEndTime(
                            data.breakEndTime ? new Date(data.breakEndTime) : null,
                        );
                    } catch {
                        return;
                    }
                });

                es.addEventListener('assigned_services', (e: MessageEvent) => {
                    try {
                        const payload = JSON.parse(e.data);
                        if (payload?.status !== 'success') return;

                        const services: AssignedService[] = payload.data ?? [];
                        setAssignedServices(services);

                        setSelectedService((prev) => {
                            const current =
                                prev && services.some((s) => String(s.id) === prev)
                                    ? prev
                                    : null;

                            const fallback = services.length > 0 ? String(services[0].id) : null;
                            return current ?? fallback;
                        });
                    } catch {
                        return;
                    }
                });

                es.addEventListener('queue_stats', (e: MessageEvent) => {
                    try {
                        const data: QueueStatsResponse = JSON.parse(e.data);
                        if (data.status !== 'success') return;
                        setStats(data);
                    } catch {
                        return;
                    }
                });

                es.onerror = () => {
                    es.close();
                    if (cancelled) return;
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
                esRef.current?.close();
                esRef.current = null;
            };
        }

        let cancelled = false;

        const pollBreakStatus = async () => {
            try {
                const res = await axios.get<BreakStatusResponse>(
                    `/api/counters/${counterId}/break/status`,
                    { headers: { 'Cache-Control': 'no-store' } },
                );
                if (res.data.status !== 'success') return;
                setIsOnBreak(Boolean(res.data.isOnBreak));
                setBreakStartTime(
                    res.data.breakStartTime ? new Date(res.data.breakStartTime) : null,
                );
                setBreakEndTime(
                    res.data.breakEndTime ? new Date(res.data.breakEndTime) : null,
                );
            } catch {
                return;
            }
        };

        const pollAssignedServices = async () => {
            try {
                const res = await axios.get<{ status: string; data: AssignedService[] }>(
                    `/api/counters/${counterId}/assigned-services`,
                    { headers: { 'Cache-Control': 'no-store' } },
                );
                if (res.data.status !== 'success') return;
                const services = res.data.data ?? [];
                setAssignedServices(services);
                setSelectedService((prev) => {
                    const current =
                        prev && services.some((s) => String(s.id) === prev) ? prev : null;
                    const fallback = services.length > 0 ? String(services[0].id) : null;
                    return current ?? fallback;
                });
            } catch {
                return;
            }
        };

        const pollStats = async () => {
            try {
                const url = `/api/counters/${counterId}/queue-stats${
                    selectedService ? `?serviceId=${encodeURIComponent(selectedService)}` : ''
                }`;
                const res = await axios.get<QueueStatsResponse>(url, {
                    headers: { 'Cache-Control': 'no-store' },
                });
                if (res.data.status !== 'success') return;
                setStats(res.data);
            } catch {
                return;
            }
        };

        void pollBreakStatus();
        void pollAssignedServices();
        void pollStats();

        const timers = [
            window.setInterval(() => { if (!cancelled) void pollBreakStatus(); }, 2000),
            window.setInterval(() => { if (!cancelled) void pollAssignedServices(); }, 2500),
            window.setInterval(() => { if (!cancelled) void pollStats(); }, 2000),
        ];

        return () => {
            cancelled = true;
            timers.forEach((t) => window.clearInterval(t));
        };
    }, [autoRefresh, counterId, selectedService, transport]);

    const callNext = async () => {
        if (!counterId) return;
        if (isCallingTicket) return;
        setError(null);
        setInfo(null);
        setIsCallingTicket(true);
        try {
            const serviceid = selectedService ? Number(selectedService) : undefined;
            const res = await axios.post<CallResult>('/api/queue/call', {
                usersID,
                counterid: counterId,
                serviceid,
            });

            if (res.data.status === 'success') {
                const payload = res.data as Extract<
                    CallResult,
                    { status: 'success' }
                >;
                setLastCall(payload);
                setCallStartTime(Date.now());
                setTimes(3);
                setPulseAnimation(false);
                setRecentTickets((prev) => {
                    const next = [
                        {
                            number: payload.FullTicketNumber,
                            time: 'just now',
                            timestamp: Date.now(),
                        },
                        ...prev,
                    ];
                    return next.slice(0, 8);
                });
                return;
            }

            if (res.data.status === 'empty') {
                setLastCall(null);
                setInfo('No tickets in queue.');
                return;
            }

            if (res.data.status === 'retry') {
                setError('Race detected, please try again.');
                return;
            }

            if (res.data.status === 'error') {
                setError(res.data.message);
                return;
            }
        } catch (e: any) {
            setError(
                e?.response?.data?.message ?? e?.message ?? 'Failed to call',
            );
        } finally {
            setIsCallingTicket(false);
        }
    };

    const recall = async () => {
        if (!lastCall || !counterId) return;
        setError(null);
        setInfo(null);
        try {
            if (times <= 0) {
                await markMissed(true);
                await new Promise((r) => setTimeout(r, 800));
                await callNext();
                return;
            }

            setPulseAnimation(true);
            const res = await axios.post<CallResult>('/api/queue/call-again', {
                queueid: lastCall.queueid,
                counterid: counterId,
                usersID,
            });

            if (res.data.status === 'success') {
                // Update lastCall to trigger blinking animation
                setLastCall({
                    ...lastCall,
                    status: 'success',
                    TicketNumber: res.data.TicketNumber,
                    Prefix: res.data.Prefix,
                    FullTicketNumber: res.data.FullTicketNumber,
                    EffectiveServiceID: res.data.EffectiveServiceID,
                });
                setCallStartTime(Date.now()); // Reset call start time for recall
                setTimes((t) => Math.max(0, t - 1));
                setTimeout(() => setPulseAnimation(false), 600);
                setInfo('Ticket recalled.');
                return;
            }

            setPulseAnimation(false);
            setError(
                (res.data as any)?.message ?? 'Failed to recall',
            );
        } catch (e: any) {
            setPulseAnimation(false);
            setError(
                e?.response?.data?.message ?? e?.message ?? 'Failed to recall',
            );
        }
    };

    const markMissed = async (silent?: boolean) => {
        if (!lastCall) return;
        setError(null);
        if (!silent) setInfo(null);
        try {
            await axios.post('/api/queue/missed', { queueid: lastCall.queueid });
            setLastCall(null);
            setCallStartTime(null);
            setTimes(3);
            if (!silent) setInfo('Ticket marked as missed.');
        } catch (e: any) {
            setError(
                e?.response?.data?.message ??
                    e?.message ??
                    'Failed to mark missed',
            );
        }
    };

    const openTransfer = async () => {
        if (!lastCall) return;
        setError(null);
        setInfo(null);
        setShowTransferModal(true);

        if (departments.length > 0) return;
        try {
            const res = await axios.get('/api/departments');
            const rows: Department[] = (res.data?.departments ?? []).map(
                (d: any) => ({
                    id: Number(d.id),
                    name: String(d.name),
                }),
            );
            setDepartments(rows);
        } catch (e: any) {
            setError(
                e?.response?.data?.message ??
                    e?.message ??
                    'Failed to load departments',
            );
        }
    };

    const openSearchTransfer = async () => {
        if (!searchedTicket) return;
        setError(null);
        setInfo(null);
        setShowSearchTransferModal(true);

        if (departments.length > 0) return;
        try {
            const res = await axios.get('/api/departments');
            const rows: Department[] = (res.data?.departments ?? []).map(
                (d: any) => ({
                    id: Number(d.id),
                    name: String(d.name),
                }),
            );
            setDepartments(rows);
        } catch (e: any) {
            setError(
                e?.response?.data?.message ??
                    e?.message ??
                    'Failed to load departments',
            );
        }
    };

    const handleSearch = async () => {
        const trimmed = searchInput.trim().toUpperCase();
        if (!trimmed) {
            setError('Enter a ticket number (e.g., PAY024)');
            return;
        }

        setSearchLoading(true);
        setError(null);
        setInfo(null);
        try {
            const res = await axios.get('/api/queue/search-ticket', {
                params: { ticket: trimmed },
            });
            if (res.data?.status !== 'success') {
                setError(res.data?.message ?? 'Ticket not found for today');
                return;
            }

            const ticket: SearchedTicket = {
                QueueID: Number(res.data.ticket.QueueID),
                TicketNumber: String(res.data.ticket.TicketNumber),
                ServiceName: String(res.data.ticket.ServiceName ?? ''),
                DepartmentName: String(res.data.ticket.DepartmentName ?? ''),
                ServiceID: Number(res.data.ticket.ServiceID ?? 0),
            };

            setSearchedTicket(ticket);
            setInfo('Ticket found.');
        } catch (e: any) {
            setError(
                e?.response?.data?.message ??
                    e?.message ??
                    'Error searching ticket',
            );
        } finally {
            setSearchLoading(false);
        }
    };

    const handleRequeue = async () => {
        if (!searchedTicket) return;
        setError(null);
        setInfo(null);
        try {
            const res = await axios.post('/api/queue/requeue', {
                queueId: searchedTicket.QueueID,
            });
            if (res.data?.status === 'success') {
                setSearchedTicket(null);
                setSearchInput('');
                setInfo('Ticket re-queued.');
                return;
            }
            setError(res.data?.message ?? 'Failed to re-queue ticket');
        } catch (e: any) {
            setError(
                e?.response?.data?.message ??
                    e?.message ??
                    'Failed to re-queue ticket',
            );
        }
    };

    const transfer = async (targetServiceId: number) => {
        if (!lastCall) return;
        if (!targetServiceId) return;
        setError(null);
        setInfo(null);
        try {
            await axios.post('/api/queue/transfer', {
                ticketNumber: lastCall.TicketNumber,
                prefix: lastCall.Prefix,
                targetServiceID: targetServiceId,
            });
            setLastCall(null);
            setCallStartTime(null);
            setTimes(3);
            setPulseAnimation(false);
            setShowTransferModal(false);
            setInfo('Transferred.');
        } catch (e: any) {
            setError(
                e?.response?.data?.message ??
                    e?.message ??
                    'Failed to transfer',
            );
        }
    };

    const transferSearched = async (targetServiceId: number) => {
        if (!searchedTicket) return;
        if (!targetServiceId) return;
        setError(null);
        setInfo(null);
        try {
            const match = searchedTicket.TicketNumber.match(/^([A-Za-z]+)(\d+)$/);
            if (!match) {
                setError('Invalid ticket format');
                return;
            }
            const [, prefix, ticketNumber] = match;
            const res = await axios.post('/api/queue/transfer', {
                prefix,
                ticketNumber,
                targetServiceID: targetServiceId,
            });
            if (res.data?.status === 'success') {
                setShowSearchTransferModal(false);
                setSearchedTicket(null);
                setSearchInput('');
                setInfo('Ticket transferred.');
                return;
            }
            setError(res.data?.message ?? 'Transfer failed');
        } catch (e: any) {
            setError(
                e?.response?.data?.message ?? e?.message ?? 'Transfer failed',
            );
        }
    };

    const startBreak = async () => {
        if (!counterId) return;
        if (breakLoading) return;
        setError(null);
        setInfo(null);
        setBreakLoading(true);
        setIsStartingBreak(true);
        try {
            const durationNumber = Number(breakDuration);
            await axios.post(`/api/counters/${counterId}/break/start`, {
                durationMinutes: durationNumber,
                breakDuration: durationNumber,
                reason: breakReason.trim(),
            });
            
            // Broadcast break status update to all displays
            localStorage.setItem('optiqueue:break:updated', String(Date.now()));
            localStorage.setItem('optiqueue:break:reason', breakReason.trim());
            

            
            setInfo('Break started.');
        } catch (e: any) {
            setError(
                e?.response?.data?.message ??
                    e?.message ??
                    'Failed to start break',
            );
        } finally {
            setBreakLoading(false);
            // Reset the flag after a short delay to allow server response to settle
            setTimeout(() => setIsStartingBreak(false), 1000);
        }
    };

    const endBreak = async () => {
        if (!counterId) return;
        if (breakLoading) return;
        setError(null);
        setInfo(null);
        setBreakLoading(true);
        try {
            await axios.post(`/api/counters/${counterId}/break/end`, {});
            
            // Broadcast break status update to all displays
            localStorage.setItem('optiqueue:break:updated', String(Date.now()));
            // Clear the break reason from localStorage
            localStorage.removeItem('optiqueue:break:reason');
            
            setInfo('Break ended.');
        } catch (e: any) {
            setError(
                e?.response?.data?.message ??
                    e?.message ??
                    'Failed to end break',
            );
        } finally {
            setBreakLoading(false);
        }
    };

    const selectCounter = (id: number) => {
        setCounterId(id);
        setSelectedService(null);
        setLastCall(null);
        setRecentTickets([]);
        setStats(null);
        setAssignedServices([]);
    };

    const queueCount = stats?.totalQueue ?? 0;
    const servedCount = stats?.served ?? 0;
    const avgTimeLabel = stats ? formatAvgTime(stats.avgServiceTime, stats.served) : 'No data';
    
    // Debug logging
    useEffect(() => {
        if (stats) {
            console.log('Stats Debug:', {
                served: stats.served,
                avgServiceTime: stats.avgServiceTime,
                avgTimeLabel: avgTimeLabel
            });
        }
    }, [stats, avgTimeLabel]);

    return (
        <AuthenticatedLayout header="Call Window">
            <Head title={branding?.appName ? `Call Window - ${branding.appName}` : 'Call Window'} />

            <div className="relative overflow-hidden p-2 sm:p-4 lg:p-6">
                <div className="fixed inset-0 z-0">
                    <div className="absolute -left-4 top-0 h-72 w-72 animate-blob rounded-full bg-purple-300 opacity-20 mix-blend-multiply blur-xl filter dark:bg-purple-900 dark:opacity-10" />
                    <div className="animation-delay-2000 absolute -right-4 top-0 h-72 w-72 animate-blob rounded-full bg-yellow-300 opacity-20 mix-blend-multiply blur-xl filter dark:bg-yellow-900 dark:opacity-10" />
                    <div className="animation-delay-4000 absolute -bottom-8 left-20 h-72 w-72 animate-blob rounded-full bg-pink-300 opacity-20 mix-blend-multiply blur-xl filter dark:bg-pink-900 dark:opacity-10" />
                </div>

                <div className="relative z-10 mx-auto max-w-7xl space-y-6 sm:space-y-8">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700/50 dark:bg-slate-800/70 dark:backdrop-blur-xl sm:rounded-2xl sm:p-6">
                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                            <div className="flex-1">
                                <div className="mb-2 flex items-center gap-3">
                                    <div className="relative">
                                        <div className="h-3 w-3 animate-pulse rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/50" />
                                        <div className="absolute inset-0 h-3 w-3 animate-ping rounded-full bg-emerald-500" />
                                    </div>
                                    <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-500 dark:text-emerald-400">
                                        Live Session
                                        <Sparkles className="h-4 w-4 animate-pulse" />
                                    </span>
                                </div>
                                <h1 className="mb-2 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl lg:text-4xl">
                                    {counterName}
                                </h1>
                                <div className="flex items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
                                    <div className="flex items-center gap-2">
                                        <Clock className="h-4 w-4" />
                                        <span className="font-mono font-semibold text-slate-900 dark:text-white">
                                            {formatHms(sessionTime)}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Award className="h-4 w-4 text-yellow-500" />
                                        <span className="font-semibold">
                                            {ticketsPerMinute} tickets/min
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2 sm:gap-4">
                                <div className="group min-w-[90px] rounded-xl border border-blue-300 bg-gradient-to-br from-blue-100/70 to-blue-200/40 p-3 text-center backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-blue-500/20 dark:border-blue-500/30 dark:from-blue-600/20 dark:to-blue-800/20 sm:min-w-[140px] sm:rounded-2xl sm:p-5">
                                    <div className="mb-2 flex items-center justify-center gap-2 sm:mb-3">
                                        <div className="rounded-lg bg-blue-200/70 p-1 transition-colors group-hover:bg-blue-300/80 dark:bg-blue-500/20 dark:group-hover:bg-blue-500/30 sm:p-2">
                                            <ClipboardList className="h-4 w-4 text-blue-700 dark:text-blue-400 sm:h-5 sm:w-5" />
                                        </div>
                                    </div>
                                    <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-blue-700 dark:text-blue-300 sm:mb-2 sm:text-xs">
                                        Queue
                                    </p>
                                    <div className="relative">
                                        <p className="tabular-nums text-3xl font-black text-blue-700 dark:text-blue-400 sm:text-4xl lg:text-5xl">
                                            {queueCount}
                                        </p>
                                        <div className="absolute inset-0 -z-10 bg-blue-300/40 blur-2xl dark:bg-blue-400/20" />
                                    </div>
                                </div>

                                <div className="group min-w-[90px] rounded-xl border border-emerald-300 bg-gradient-to-br from-emerald-100/70 to-emerald-200/40 p-3 text-center backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-emerald-500/20 dark:border-emerald-500/30 dark:from-emerald-600/20 dark:to-emerald-800/20 sm:min-w-[140px] sm:rounded-2xl sm:p-5">
                                    <div className="mb-2 flex items-center justify-center gap-2 sm:mb-3">
                                        <div className="rounded-lg bg-emerald-200/70 p-1 transition-colors group-hover:bg-emerald-300/80 dark:bg-emerald-500/20 dark:group-hover:bg-emerald-500/30 sm:p-2">
                                            <UserX className="h-4 w-4 text-emerald-700 dark:text-emerald-400 sm:h-5 sm:w-5" />
                                        </div>
                                    </div>
                                    <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-emerald-700 dark:text-emerald-300 sm:mb-2 sm:text-xs">
                                        Served
                                    </p>
                                    <div className="relative">
                                        <p className="tabular-nums text-3xl font-black text-emerald-700 dark:text-emerald-400 sm:text-4xl lg:text-5xl">
                                            {servedCount}
                                        </p>
                                        <div className="absolute inset-0 -z-10 bg-emerald-300/40 blur-2xl dark:bg-emerald-400/20" />
                                    </div>
                                </div>

                                <div className="group min-w-[90px] rounded-xl border border-purple-300 bg-gradient-to-br from-purple-100/70 to-purple-200/40 p-3 text-center backdrop-blur-sm transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/20 dark:border-purple-500/30 dark:from-purple-600/20 dark:to-purple-800/20 sm:min-w-[140px] sm:rounded-2xl sm:p-5">
                                    <div className="mb-2 flex items-center justify-center gap-2 sm:mb-3">
                                        <div className="rounded-lg bg-purple-200/70 p-1 transition-colors group-hover:bg-purple-300/80 dark:bg-purple-500/20 dark:group-hover:bg-purple-500/30 sm:p-2">
                                            <Activity className="h-4 w-4 text-purple-700 dark:text-purple-400 sm:h-5 sm:w-5" />
                                        </div>
                                    </div>
                                    <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-purple-700 dark:text-purple-300 sm:mb-2 sm:text-xs">
                                        Avg. Time
                                    </p>
                                    <div className="relative">
                                        <p className="text-xl font-black text-purple-700 dark:text-purple-400 sm:text-2xl lg:text-3xl">
                                            {avgTimeLabel}
                                        </p>
                                        <div className="absolute inset-0 -z-10 bg-purple-300/40 blur-2xl dark:bg-purple-400/20" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {info && (
                        <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
                            {info}
                        </div>
                    )}

                    {!counterId && (
                        <div className="rounded-2xl border border-border bg-card p-6">
                            <div className="text-base font-semibold text-foreground">
                                Select a Counter
                            </div>
                            <div className="mt-2 text-sm text-muted-foreground">
                                This account has no assigned counter. Choose one to open the call window.
                            </div>
                            <div className="mt-4">
                                <select
                                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                                    value={counterId || ''}
                                    onChange={(e) =>
                                        selectCounter(Number(e.target.value || 0))
                                    }
                                    disabled={loadingCounters}
                                >
                                    <option value="">Select…</option>
                                    {counters.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    {counterId && (
                        <>
                            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
                                <div className="space-y-6 sm:space-y-8 lg:col-span-8">
                                    <div className="group relative">
                                        <div className="absolute -inset-1 animate-tilt rounded-3xl bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 opacity-30 blur-2xl transition duration-1000 group-hover:opacity-60" />
                                        <div className="relative overflow-hidden rounded-3xl border border-white/20 bg-white/90 p-8 text-center shadow-2xl ring-1 ring-black/5 backdrop-blur-3xl dark:border-slate-700/50 dark:bg-slate-900/90 dark:ring-white/10 sm:p-12">
                                            <div className="absolute left-0 right-0 top-0 h-1.5 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500" />

                                            <div className="relative z-10 mb-8 flex items-center justify-center gap-3 sm:mb-10">
                                                <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                                                <p className="text-sm font-black uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400 sm:text-base">
                                                    Now Serving
                                                </p>
                                                <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                                            </div>

                                            <div className="relative z-20 mb-10 flex min-h-[140px] items-center justify-center">
                                                {lastCall?.FullTicketNumber ? (
                                                    <div
                                                        className={
                                                            'relative transition-transform ' +
                                                            (pulseAnimation ? 'scale-110' : 'scale-100')
                                                        }
                                                    >
                                                        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-500/30 to-purple-500/30 blur-2xl" />
                                                        <p className="relative z-50 font-mono text-7xl font-black tracking-tighter text-slate-900 drop-shadow-2xl dark:text-white sm:text-8xl lg:text-9xl">
                                                            {lastCall.FullTicketNumber}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-600">
                                                        <Sparkles className="mb-3 h-12 w-12 opacity-50" />
                                                        <p className="text-xl font-bold tracking-wide">
                                                            Waiting for ticket...
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="relative z-10 flex flex-wrap items-center justify-center gap-4">
                                                <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-3 shadow-sm backdrop-blur-md dark:border-amber-800/50 dark:bg-amber-900/20">
                                                    <div className="rounded-lg bg-amber-100 p-1.5 dark:bg-amber-900/40">
                                                        <Bell className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                                    </div>
                                                    <div className="flex flex-col items-start">
                                                        <span className="mb-0.5 text-[10px] font-bold uppercase tracking-wider leading-none text-amber-600/80 dark:text-amber-400/80">
                                                            Remaining
                                                        </span>
                                                        <span className="text-lg font-black leading-none text-amber-700 dark:text-amber-400">
                                                            {times}
                                                        </span>
                                                    </div>
                                                </div>

                                                {lastCall?.FullTicketNumber && (
                                                    <div className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 px-5 py-3 shadow-sm backdrop-blur-md dark:border-blue-800/50 dark:bg-blue-900/20">
                                                        <div className="rounded-lg bg-blue-100 p-1.5 dark:bg-blue-900/40">
                                                            <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                                        </div>
                                                        <div className="flex flex-col items-start">
                                                            <span className="mb-0.5 text-[10px] font-bold uppercase tracking-wider leading-none text-blue-600/80 dark:text-blue-400/80">
                                                                Status
                                                            </span>
                                                            <span className="text-sm font-bold leading-none text-blue-700 dark:text-blue-300">
                                                                In Progress
                                                            </span>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-6">
                                        <button
                                            onClick={callNext}
                                            disabled={isOnBreak || isCallingTicket}
                                            className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 p-8 shadow-xl shadow-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none md:col-span-6"
                                        >
                                            <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/10 blur-3xl transition-colors group-hover:bg-white/20" />
                                            <div className="relative flex flex-col items-center justify-center gap-3 text-white">
                                                <div className="rounded-2xl bg-white/20 p-4 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110">
                                                    <PhoneCall className="h-8 w-8" />
                                                </div>
                                                <div className="text-center">
                                                    <span className="block text-2xl font-black tracking-tight">
                                                        Call Next
                                                    </span>
                                                    <span className="text-sm font-medium text-emerald-100 opacity-90">
                                                        Call the next waiting ticket
                                                    </span>
                                                </div>
                                            </div>
                                        </button>

                                        <div className="grid grid-cols-2 gap-4 md:col-span-6 md:gap-6">
                                            <button
                                                onClick={recall}
                                                disabled={!lastCall || isOnBreak || isCallingTicket}
                                                className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 p-6 shadow-lg shadow-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                                            >
                                                <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl transition-colors group-hover:bg-white/20" />
                                                <div className="relative flex flex-col items-center justify-center gap-3 text-white">
                                                    <div className="rounded-xl bg-white/20 p-3 backdrop-blur-sm transition-transform duration-500 group-hover:rotate-180">
                                                        <Repeat2 className="h-6 w-6" />
                                                    </div>
                                                    <div className="text-center">
                                                        <span className="block text-lg font-bold">
                                                            Recall
                                                        </span>
                                                        <span className="text-xs font-medium text-blue-100 opacity-80">
                                                            Notify again
                                                        </span>
                                                    </div>
                                                </div>
                                            </button>

                                            <button
                                                onClick={openTransfer}
                                                disabled={!lastCall || isOnBreak}
                                                className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-500 to-purple-600 p-6 shadow-lg shadow-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
                                            >
                                                <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl transition-colors group-hover:bg-white/20" />
                                                <div className="relative flex flex-col items-center justify-center gap-3 text-white">
                                                    <div className="rounded-xl bg-white/20 p-3 backdrop-blur-sm transition-transform group-hover:translate-x-1">
                                                        <ArrowRightLeft className="h-6 w-6" />
                                                    </div>
                                                    <div className="text-center">
                                                        <span className="block text-lg font-bold">
                                                            Transfer
                                                        </span>
                                                        <span className="text-xs font-medium text-violet-100 opacity-80">
                                                            Move ticket
                                                        </span>
                                                    </div>
                                                </div>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                                            <div className="mb-4 flex items-center gap-2">
                                                <div className="rounded-lg bg-indigo-100 p-2 dark:bg-indigo-900/30">
                                                    <Timer className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                                                </div>
                                                <h3 className="font-bold text-slate-700 dark:text-slate-300">
                                                    Current Session
                                                </h3>
                                            </div>

                                            {lastCall?.FullTicketNumber ? (
                                                <div className="space-y-4">
                                                    <div className="flex items-end justify-between">
                                                        <div>
                                                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                                Serving
                                                            </p>
                                                            <p className="text-3xl font-black text-slate-900 dark:text-white">
                                                                {lastCall.FullTicketNumber}
                                                            </p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                                Timer
                                                            </p>
                                                            <div className="flex items-center justify-end gap-1.5 text-emerald-600 dark:text-emerald-400">
                                                                <Timer className="h-4 w-4 animate-pulse" />
                                                                <p className="font-mono text-2xl font-bold">
                                                                    {elapsedTime}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                                                        <p className="mb-1 text-xs text-slate-500">
                                                            Service Type
                                                        </p>
                                                        <p className="truncate font-medium text-slate-700 dark:text-slate-300">
                                                            {assignedServices.find(
                                                                (s) =>
                                                                    String(s.id) ===
                                                                    String(selectedService),
                                                            )?.name || 'General Inquiry'}
                                                        </p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex h-32 flex-col items-center justify-center text-slate-400 dark:text-slate-500">
                                                    <Clock className="mb-2 h-8 w-8 opacity-50" />
                                                    <p className="text-sm font-medium">
                                                        Waiting for call...
                                                    </p>
                                                </div>
                                            )}
                                        </div>

                                        <div className="relative flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                                            <div className="mb-4 flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className="rounded-lg bg-emerald-100 p-2 dark:bg-emerald-900/30">
                                                        <Activity className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                                    </div>
                                                    <h3 className="font-bold text-slate-700 dark:text-slate-300">
                                                        Throughput
                                                    </h3>
                                                </div>
                                                <div className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-500 dark:bg-slate-800">
                                                    Last 5 Hrs
                                                </div>
                                            </div>

                                            <div className="flex flex-1 items-end gap-2">
                                                {(() => {
                                                    const rows = stats?.throughputHistory ?? [];
                                                    const view = rows.length > 0 ? rows : [
                                                        { time: '9am', count: 0 },
                                                        { time: '10am', count: 0 },
                                                        { time: '11am', count: 0 },
                                                        { time: '12pm', count: 0 },
                                                        { time: '1pm', count: 0 },
                                                    ];
                                                    const max = Math.max(1, ...view.map((r) => r.count));
                                                    return view.map((r, idx) => {
                                                        const pct = Math.max(8, Math.round((r.count / max) * 100));
                                                        const isLast = idx === view.length - 1;
                                                        return (
                                                            <div key={r.time} className="flex flex-1 flex-col items-center gap-2">
                                                                <div className="flex h-20 w-full items-end">
                                                                    <div
                                                                        className={
                                                                            'w-full rounded-md transition-colors ' +
                                                                            (isLast ? 'bg-violet-500/70' : 'bg-slate-300 dark:bg-slate-700')
                                                                        }
                                                                        style={{ height: `${pct}%` }}
                                                                    />
                                                                </div>
                                                                <div className="text-[10px] text-slate-400 dark:text-slate-500">
                                                                    {r.time}
                                                                </div>
                                                            </div>
                                                        );
                                                    });
                                                })()}
                                            </div>
                                        </div>

                                        <div className="relative col-span-1 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-lg dark:border-slate-800 dark:bg-slate-900 md:col-span-2">
                                            <div className="mb-4 flex items-center gap-2">
                                                <div className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
                                                    <List className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                                                </div>
                                                <h3 className="font-bold text-slate-700 dark:text-slate-300">
                                                    Upcoming Queue
                                                </h3>
                                            </div>

                                            {(stats?.nextTickets ?? []).length === 0 ? (
                                                <div className="flex flex-col items-center justify-center py-8 text-slate-400 dark:text-slate-500">
                                                    <History className="mb-2 h-8 w-8 opacity-50" />
                                                    <p className="text-sm">
                                                        Queue is empty
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="flex gap-4 overflow-x-auto pb-2">
                                                    {(stats?.nextTickets ?? []).map((ticket, i) => (
                                                        <div
                                                            key={`${ticket}-${i}`}
                                                            className={
                                                                'flex h-24 w-24 flex-shrink-0 flex-col items-center justify-center rounded-2xl border-2 transition-all duration-300 ' +
                                                                (i === 0
                                                                    ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-900/20'
                                                                    : 'border-slate-100 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50')
                                                            }
                                                        >
                                                            <span className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">
                                                                {i === 0 ? 'Next' : `#${i + 1}`}
                                                            </span>
                                                            <span
                                                                className={
                                                                    'font-mono text-xl font-black ' +
                                                                    (i === 0
                                                                        ? 'text-emerald-600 dark:text-emerald-400'
                                                                        : 'text-slate-700 dark:text-slate-300')
                                                                }
                                                            >
                                                                {ticket}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6 lg:col-span-4">
                                    <div className="rounded-3xl border border-slate-200/60 bg-white/80 p-6 shadow-xl shadow-slate-200/20 backdrop-blur-xl dark:border-slate-800/60 dark:bg-slate-900/80 dark:shadow-slate-900/20">
                                        <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                            Service Selection
                                        </h3>

                                        {assignedServices.length === 0 ? (
                                            <div className="text-sm text-slate-500 dark:text-slate-400">
                                                No assigned services
                                            </div>
                                        ) : (
                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <h2 className="text-xs font-bold uppercase tracking-widest text-slate-700 dark:text-slate-400 sm:text-sm">
                                                        Available Services
                                                    </h2>
                                                    <button
                                                        type="button"
                                                        onClick={() => setAutoRefresh((v) => !v)}
                                                        className="flex items-center gap-2 text-xs text-slate-500"
                                                    >
                                                        <Bell className="h-3 w-3" />
                                                        <span className="hidden sm:inline">
                                                            {autoRefresh
                                                                ? 'Auto-refresh enabled'
                                                                : 'Auto-refresh disabled'}
                                                        </span>
                                                    </button>
                                                </div>
                                                <div className="grid grid-cols-1 gap-3">
                                                    {assignedServices.map((service) => (
                                                        <button
                                                            key={service.id}
                                                            onClick={() => setSelectedService(String(service.id))}
                                                            className={
                                                                'group relative w-full overflow-hidden rounded-xl px-4 py-4 text-left text-sm font-bold transition-all duration-300 sm:text-base ' +
                                                                (selectedService === String(service.id)
                                                                    ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-500/30'
                                                                    : 'border-2 border-slate-200 bg-slate-100 text-slate-800 hover:border-blue-400/70 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300 dark:hover:border-blue-500/50 dark:hover:bg-slate-800')
                                                            }
                                                        >
                                                            <div className="relative z-10 flex items-center justify-between">
                                                                <span className="truncate">
                                                                    {service.name}
                                                                </span>
                                                                <span
                                                                    className={
                                                                        'flex h-6 min-w-[1.5rem] flex-shrink-0 items-center justify-center rounded-full px-2 text-xs font-black tabular-nums ' +
                                                                        (selectedService === String(service.id)
                                                                            ? 'bg-white/20 text-white'
                                                                            : 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400')
                                                                    }
                                                                >
                                                                    {service.queueCount}
                                                                </span>
                                                            </div>
                                                            {selectedService === String(service.id) && (
                                                                <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-blue-400/0 via-blue-400/10 to-blue-400/0" />
                                                            )}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {isOnBreak ? (
                                        <div className="relative overflow-hidden rounded-2xl border-2 border-orange-200 bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100 shadow-xl">
                                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,_rgba(251,146,60,0.15)_0%,_transparent_50%)]" />
                                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_50%,_rgba(245,158,11,0.15)_0%,_transparent_50%)]" />

                                            <div className="relative space-y-4 p-6">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <div className="relative">
                                                            <div className="absolute inset-0 animate-ping rounded-full bg-orange-400 opacity-75" />
                                                            <div className="relative rounded-full bg-gradient-to-br from-orange-500 to-amber-600 p-3 shadow-lg">
                                                                <Coffee className="h-6 w-6 text-white" />
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <h3 className="text-lg font-bold text-orange-900">
                                                                On Break
                                                            </h3>
                                                            <p className="text-sm text-orange-700">
                                                                {counterName}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 shadow-md backdrop-blur-sm">
                                                        <Clock className="h-5 w-5 text-orange-600" />
                                                        <span className="font-mono text-2xl font-black text-orange-900">
                                                            {breakRemaining}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between text-xs font-semibold text-orange-800">
                                                        <span>Time Remaining</span>
                                                        <span>{Math.round(breakProgress)}%</span>
                                                    </div>
                                                    <div className="relative h-3 overflow-hidden rounded-full bg-orange-200/50 shadow-inner">
                                                        <div
                                                            className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 shadow-lg transition-all duration-300 ease-linear"
                                                            style={{ width: `${breakProgress}%` }}
                                                        >
                                                            <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                                                        </div>
                                                    </div>
                                                </div>

                                                <button
                                                    onClick={endBreak}
                                                    disabled={breakLoading}
                                                    className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-red-600 via-red-700 to-red-800 px-6 py-4 font-bold text-white shadow-lg transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <div className="absolute inset-0 translate-x-[-200%] bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-[200%]" />
                                                    <div className="relative flex items-center justify-center gap-2">
                                                        <Square className="h-5 w-5" />
                                                        <span className="text-lg">
                                                            {breakLoading ? 'Ending...' : 'End Break Now'}
                                                        </span>
                                                    </div>
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="relative overflow-hidden rounded-2xl border-2 border-slate-200 bg-gradient-to-br from-white via-slate-50 to-blue-50 shadow-xl">
                                            <div className="absolute inset-0 bg-[linear-gradient(45deg,_transparent_25%,_rgba(59,130,246,0.05)_25%,_rgba(59,130,246,0.05)_50%,_transparent_50%,_transparent_75%,_rgba(59,130,246,0.05)_75%)] bg-[length:20px_20px]" />

                                            <div className="relative space-y-5 p-6">
                                                <div className="flex items-center gap-3">
                                                    <div className="rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 p-3 shadow-lg">
                                                        <Coffee className="h-6 w-6 text-white" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-lg font-bold text-slate-900">
                                                            Take a Break
                                                        </h3>
                                                        <p className="text-sm text-slate-600">
                                                            {counterName}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                    <label className="block text-sm font-semibold text-slate-700">
                                                        Break Duration
                                                    </label>
                                                    <div className="grid grid-cols-5 gap-2">
                                                        {[5, 10, 15, 30, 60].map((duration) => (
                                                            <button
                                                                key={duration}
                                                                onClick={() => setBreakDuration(String(duration))}
                                                                type="button"
                                                                className={
                                                                    'relative overflow-hidden rounded-lg px-3 py-3 text-center font-bold transition-all duration-200 ' +
                                                                    (breakDuration === String(duration)
                                                                        ? 'scale-105 bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg'
                                                                        : 'border border-slate-200 bg-white text-slate-700 shadow hover:scale-105 hover:shadow-md')
                                                                }
                                                            >
                                                                <div className="text-lg">
                                                                    {duration}
                                                                </div>
                                                                <div className="text-[10px] uppercase tracking-wide opacity-90">
                                                                    min
                                                                </div>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <label className="block text-sm font-semibold text-slate-700">
                                                            Reason (Optional)
                                                        </label>
                                                        {breakReason && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setBreakReason('')}
                                                                className="text-xs text-slate-500 hover:text-slate-700 underline"
                                                            >
                                                                Clear
                                                            </button>
                                                        )}
                                                    </div>
                                                    <input
                                                        type="text"
                                                        value={breakReason}
                                                        onChange={(e) => setBreakReason(e.target.value)}
                                                        onFocus={() => setIsBreakReasonFocused(true)}
                                                        onBlur={() => setIsBreakReasonFocused(false)}
                                                        placeholder="Enter custom reason or leave empty..."
                                                        className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 transition-all focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20"
                                                    />
                                                </div>

                                                <button
                                                    onClick={startBreak}
                                                    disabled={breakLoading}
                                                    className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 px-6 py-4 font-bold text-white shadow-lg transition-all duration-300 hover:scale-[1.02] hover:shadow-2xl active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    <div className="absolute inset-0 translate-x-[-200%] bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-[200%]" />
                                                    <div className="relative flex items-center justify-center gap-2">
                                                        <Play className="h-5 w-5" />
                                                        <span className="text-lg">
                                                            {breakLoading ? 'Starting...' : 'Start Break'}
                                                        </span>
                                                    </div>
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <div className="rounded-3xl border border-slate-200/60 bg-white/80 p-6 shadow-xl shadow-slate-200/20 backdrop-blur-xl dark:border-slate-800/60 dark:bg-slate-900/80 dark:shadow-slate-900/20">
                                        <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                            History
                                        </h3>
                                        <div className="space-y-2">
                                            {recentTickets.length === 0 ? (
                                                <div className="text-sm text-slate-500 dark:text-slate-400">
                                                    —
                                                </div>
                                            ) : (
                                                recentTickets.map((ticket, i) => (
                                                    <div
                                                        key={`${ticket.number}-${ticket.timestamp}-${i}`}
                                                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 transition-all hover:scale-[1.02] dark:border-slate-700 dark:bg-slate-900/50"
                                                    >
                                                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                                                            {ticket.number}
                                                        </span>
                                                        <span className="tabular-nums text-xs text-slate-500">
                                                            {ticket.time}
                                                        </span>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-xl border border-slate-200 bg-white/90 p-4 shadow-xl backdrop-blur-xl dark:border-slate-700/50 dark:bg-slate-800/50 sm:rounded-2xl sm:p-6">
                                <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                                    <h3 className="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                                        Quick Ticket Search
                                    </h3>
                                    <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-slate-900/50 dark:text-slate-500">
                                        Today&apos;s tickets only
                                    </span>
                                </div>

                                <div className="flex flex-col gap-3 sm:flex-row">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 sm:left-4 sm:h-5 sm:w-5" />
                                        <input
                                            type="text"
                                            value={searchInput}
                                            onChange={(e) => setSearchInput(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                            placeholder="Enter ticket number (e.g., PAY024)"
                                            className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900/50 dark:text-white dark:placeholder:text-slate-500 sm:py-4 sm:pl-12 sm:text-base"
                                        />
                                    </div>
                                    <button
                                        onClick={handleSearch}
                                        disabled={searchLoading}
                                        className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/30 transition-all hover:scale-105 hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100 sm:px-8 sm:py-4 sm:text-base"
                                    >
                                        {searchLoading ? 'Searching...' : 'Search'}
                                    </button>
                                </div>

                                {searchedTicket && (
                                    <div className="mt-4 rounded-xl border-2 border-blue-300 bg-slate-50/90 p-4 dark:border-blue-500/30 dark:bg-slate-900/50 sm:mt-6 sm:p-6">
                                        <div className="flex flex-col gap-4">
                                            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                                                <div>
                                                    <p className="mb-1 text-xs text-slate-600 dark:text-slate-400">
                                                        Ticket Number
                                                    </p>
                                                    <p className="text-xl font-black text-blue-700 dark:text-blue-400 sm:text-2xl">
                                                        {searchedTicket.TicketNumber}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="mb-1 text-xs text-slate-600 dark:text-slate-400">
                                                        Service
                                                    </p>
                                                    <p className="text-sm font-semibold text-slate-900 dark:text-white sm:text-base">
                                                        {searchedTicket.ServiceName}
                                                    </p>
                                                </div>
                                                <div className="col-span-2 sm:col-span-1">
                                                    <p className="mb-1 text-xs text-slate-600 dark:text-slate-400">
                                                        Department
                                                    </p>
                                                    <p className="text-sm font-semibold text-slate-900 dark:text-white sm:text-base">
                                                        {searchedTicket.DepartmentName}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex flex-col gap-3 sm:flex-row">
                                                <button
                                                    onClick={handleRequeue}
                                                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-emerald-500/30 bg-white px-6 py-3 text-sm font-bold text-emerald-700 shadow-lg shadow-emerald-500/10 transition-all hover:scale-[1.02] hover:border-emerald-500 dark:bg-slate-800 dark:text-emerald-400 sm:text-base"
                                                >
                                                    <RotateCcw className="h-5 w-5" />
                                                    Re-Queue (5 min)
                                                </button>

                                                <button
                                                    onClick={openSearchTransfer}
                                                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-orange-500 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-orange-500/30 transition-all hover:scale-[1.02] hover:from-orange-500 hover:to-orange-400 sm:text-base"
                                                >
                                                    <ArrowRight className="h-5 w-5" />
                                                    Transfer
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {showTransferModal && (
                <TransferModal
                    isOpen={showTransferModal}
                    onClose={() => setShowTransferModal(false)}
                    ticketNumber={lastCall?.FullTicketNumber ?? ''}
                    departments={departments}
                    onTransfer={transfer}
                    theme="orange"
                />
            )}

            {showSearchTransferModal && (
                <TransferModal
                    isOpen={showSearchTransferModal}
                    onClose={() => setShowSearchTransferModal(false)}
                    ticketNumber={searchedTicket?.TicketNumber ?? ''}
                    departments={departments}
                    onTransfer={transferSearched}
                    theme="blue"
                    sourceService={searchedTicket?.ServiceName ?? ''}
                />
            )}
        </AuthenticatedLayout>
    );
}
