import GuestLayout from '@/Layouts/GuestLayout';
import { Head, usePage } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Users } from 'lucide-react';

type TicketStatusResponse =
    | {
          status: 'success';
          ticket: {
              QueueID: number;
              TicketNumber: string;
              ServiceName: string;
              DepartmentName: string;
              Called: number;
              Missed: number;
              canceled_by_user: boolean;
              CreatedDateTime?: string | null;
              waitingAhead: number;
              qrScanned: boolean;
              qrScannedAt?: string | null;
          };
      }
    | { status: 'error'; message: string };

type TicketStatus = 'Waiting' | 'Called' | 'Missed';

type ApiTicket = {
    QueueID: number;
    TicketNumber: string;
    ServiceName: string;
    DepartmentName: string;
    Called: number;
    Missed: number;
    canceled_by_user: boolean;
    CreatedDateTime?: string | null;
    waitingAhead: number;
    qrScanned: boolean;
    qrScannedAt?: string | null;
};

function mapStatus(ticket: ApiTicket): TicketStatus {
    if (ticket.Missed === 1 || ticket.canceled_by_user) return 'Missed';
    if (ticket.Called === 1) return 'Called';
    return 'Waiting';
}

const STATUS_CONFIG: Record<TicketStatus, { label: string; color: string; bg: string }> = {
    Waiting: {
        label: 'Waiting',
        color: 'text-amber-300',
        bg: 'bg-amber-500/10',
    },
    Called: {
        label: 'Now Serving',
        color: 'text-emerald-300',
        bg: 'bg-emerald-500/10',
    },
    Missed: {
        label: 'Missed',
        color: 'text-rose-300',
        bg: 'bg-rose-500/10',
    },
};

function formatManilaDate(date: Date, opts?: Intl.DateTimeFormatOptions): string {
    try {
        return new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            ...(opts ?? {}),
        }).format(date);
    } catch {
        return date.toLocaleDateString();
    }
}

function formatManilaTime(date: Date): string {
    try {
        return new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        }).format(date);
    } catch {
        return date.toLocaleTimeString();
    }
}

type Department = {
    id: number;
    name: string;
    status: string;
};

type Service = {
    ServiceID: number;
    Name: string;
    Prefix: string;
    status: string;
};

type GenerateTicketResponse =
    | {
          status: 'success';
          ticketNumber: string;
          waiting: number;
          token: string;
          queueId: number;
          serviceName: string;
          departmentName: string;
          studentTicketId?: number;
      }
    | { status: 'error'; message: string };

export default function TicketIndex() {
    const page: any = usePage();
    const tokenFromServer = (page?.props?.token ?? '') as string;
    const tokenFromUrl =
        typeof window !== 'undefined'
            ? new URLSearchParams(window.location.search).get('token') ?? ''
            : '';
    const token = (tokenFromUrl || tokenFromServer || '').trim();

    const [departments, setDepartments] = useState<Department[]>([]);
    const [services, setServices] = useState<Service[]>([]);
    const [departmentId, setDepartmentId] = useState<number | null>(null);
    const [serviceId, setServiceId] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [ticket, setTicket] = useState<Extract<
        GenerateTicketResponse,
        { status: 'success' }
    > | null>(null);
    const [ticketStatus, setTicketStatus] = useState<Extract<
        TicketStatusResponse,
        { status: 'success' }
    > | null>(null);
    const [loadingStatus, setLoadingStatus] = useState(false);
    const [branding, setBranding] = useState<{
        logoUrl?: string | null;
        ticketHeaderLine1?: string;
        ticketHeaderLine2?: string;
    } | null>(null);

    const ticketTransport = useMemo<'sse' | 'polling'>(() => {
        const raw = String((import.meta as any).env?.VITE_TICKET_TRANSPORT ?? '').toLowerCase();
        if (raw === 'sse' || raw === 'polling') return raw;
        return (import.meta as any).env?.PROD ? 'polling' : 'sse';
    }, []);

    const selectedDepartment = useMemo(() => {
        return departments.find((d) => d.id === departmentId) ?? null;
    }, [departments, departmentId]);

    useEffect(() => {
        let cancelled = false;
        const loadBranding = async () => {
            try {
                const res = await fetch('/api/settings/login', { cache: 'no-store' });
                if (!res.ok) return;
                const data = await res.json();
                const settings = data?.settings ?? {};
                if (!cancelled) {
                    setBranding({
                        logoUrl: settings?.logoUrl ?? null,
                        ticketHeaderLine1: settings?.ticketHeaderLine1,
                        ticketHeaderLine2: settings?.ticketHeaderLine2,
                    });
                }
            } catch {
                if (!cancelled) setBranding(null);
            }
        };
        void loadBranding();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        if (token) {
            setLoading(false);
            return;
        }
        let mounted = true;

        const load = async () => {
            try {
                const res = await axios.get<{ departments: Department[] }>(
                    '/api/departments',
                );
                if (!mounted) return;
                setDepartments(res.data.departments ?? []);
            } catch (e: any) {
                if (!mounted) return;
                setError(e?.message ?? 'Failed to load departments');
            } finally {
                if (!mounted) return;
                setLoading(false);
            }
        };

        load();

        return () => {
            mounted = false;
        };
    }, [token]);

    useEffect(() => {
        if (token) return;
        let mounted = true;

        const loadServices = async () => {
            if (!departmentId) {
                setServices([]);
                setServiceId(null);
                return;
            }

            try {
                const res = await axios.get<Service[]>('/api/services', {
                    params: { activeOnly: 'true', departmentId },
                });
                if (!mounted) return;
                setServices(res.data ?? []);
                setServiceId(null);
            } catch (e: any) {
                if (!mounted) return;
                setError(e?.message ?? 'Failed to load services');
            }
        };

        loadServices();

        return () => {
            mounted = false;
        };
    }, [departmentId, token]);

    useEffect(() => {
        if (!token) return;
        let cancelled = false;

        const markScanned = async () => {
            try {
                await axios.post(
                    '/api/qr-scan/mark',
                    { token },
                    { headers: { 'Cache-Control': 'no-store' } },
                );
            } catch {
                return;
            }
        };

        const loadStatus = async () => {
            setLoadingStatus(true);
            setError(null);
            try {
                const res = await axios.get<TicketStatusResponse>(
                    '/api/queue/ticket-status',
                    { params: { token }, headers: { 'Cache-Control': 'no-store' } },
                );
                if (cancelled) return;
                if (res.data.status === 'success') setTicketStatus(res.data);
                else setError(res.data.message);
            } catch (e: any) {
                if (cancelled) return;
                setError(
                    e?.response?.data?.message ??
                        e?.message ??
                        'Failed to load ticket status',
                );
            } finally {
                if (!cancelled) setLoadingStatus(false);
            }
        };

        void markScanned();
        void loadStatus();

        if (ticketTransport === 'sse') {
            const es = new EventSource(
                `/api/queue/ticket-status/sse?token=${encodeURIComponent(token)}`,
            );
            es.addEventListener('ticket', (e: MessageEvent) => {
                try {
                    const data: TicketStatusResponse = JSON.parse(e.data);
                    if (!cancelled && data.status === 'success') setTicketStatus(data);
                } catch {
                    return;
                }
            });
            es.onerror = () => es.close();
            return () => {
                cancelled = true;
                es.close();
            };
        }

        const timer = window.setInterval(() => {
            if (!cancelled) void loadStatus();
        }, 3000);

        return () => {
            cancelled = true;
            window.clearInterval(timer);
        };
    }, [ticketTransport, token]);

    const onGenerate = async () => {
        if (!serviceId) return;
        setSubmitting(true);
        setError(null);
        setTicket(null);

        try {
            const res = await axios.post<GenerateTicketResponse>(
                '/api/queue/generate-ticket',
                { serviceid: serviceId },
            );
            if (res.data.status === 'success') {
                setTicket(res.data);
            } else {
                setError(res.data.message);
            }
        } catch (e: any) {
            setError(e?.response?.data?.message ?? e?.message ?? 'Failed');
        } finally {
            setSubmitting(false);
        }
    };

    if (token) {
        const t = ticketStatus?.ticket ?? null;
        const status = t ? mapStatus(t) : null;

        return (
            <>
                <Head title="Ticket Status" />
                <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-50 flex items-center justify-center px-4 py-10">
                    <div className="w-full max-w-3xl">
                        <header className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                {branding?.logoUrl ? (
                                    <div className="w-10 h-10 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                                        <img
                                            src={branding.logoUrl}
                                            alt="Logo"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                ) : (
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center">
                                        <span className="font-bold text-white text-lg">
                                            {(branding?.ticketHeaderLine1 || 'O')
                                                .slice(0, 1)
                                                .toUpperCase()}
                                        </span>
                                    </div>
                                )}
                                <div>
                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                                        {branding?.ticketHeaderLine1 ||
                                            'MANUEL S. ENVERGA UNIVERSITY'}
                                    </p>
                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                                        {branding?.ticketHeaderLine2 ||
                                            'FOUNDATION - CANDELARIA INC.'}
                                    </p>
                                </div>
                            </div>
                        </header>

                        <main className="bg-slate-900/60 border border-slate-800 rounded-3xl shadow-[0_0_60px_rgba(15,23,42,0.8)] overflow-hidden">
                            <div className="bg-gradient-to-r from-cyan-500/20 via-blue-500/20 to-fuchsia-500/20 px-8 py-6 border-b border-slate-800 flex items-center justify-between">
                                <div>
                                    <h1 className="text-xl font-semibold">
                                        Ticket Status
                                    </h1>
                                    <p className="text-xs text-slate-300 mt-1">
                                        Keep this page open to track your position in real time.
                                    </p>
                                </div>
                                <Clock className="w-6 h-6 text-slate-200" />
                            </div>

                            <div className="p-8">
                                {loadingStatus && !t && (
                                    <div className="flex flex-col items-center justify-center py-16 gap-4">
                                        <div className="w-10 h-10 rounded-full border-2 border-slate-600 border-t-cyan-400 animate-spin" />
                                        <p className="text-sm text-slate-400">
                                            Loading your ticket…
                                        </p>
                                    </div>
                                )}

                                {!loadingStatus && error && (
                                    <div className="flex flex-col items-center justify-center py-16 gap-4">
                                        <AlertCircle className="w-8 h-8 text-rose-400" />
                                        <p className="text-sm text-rose-200 text-center max-w-sm">
                                            {error}
                                        </p>
                                    </div>
                                )}

                                {!error && t && status && (
                                    <div className="grid gap-8 md:grid-cols-[2fr,1.4fr]">
                                        <section className="flex flex-col gap-6">
                                            <div>
                                                <p className="text-xs font-semibold text-slate-400 uppercase tracking-[0.25em] mb-2">
                                                    Ticket Number
                                                </p>
                                                <p className="text-5xl md:text-6xl font-black tracking-tight text-cyan-300 drop-shadow-[0_0_25px_rgba(34,211,238,0.4)]">
                                                    {t.TicketNumber}
                                                </p>
                                            </div>

                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-4">
                                                    <p className="text-[0.7rem] font-semibold text-slate-400 uppercase tracking-[0.2em] mb-1">
                                                        Department
                                                    </p>
                                                    <p className="text-sm font-medium text-slate-100">
                                                        {t.DepartmentName}
                                                    </p>
                                                </div>
                                                <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-4">
                                                    <p className="text-[0.7rem] font-semibold text-slate-400 uppercase tracking-[0.2em] mb-1">
                                                        Service
                                                    </p>
                                                    <p className="text-sm font-medium text-slate-100">
                                                        {t.ServiceName}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-3">
                                                <div
                                                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border border-transparent ${STATUS_CONFIG[status].bg} ${STATUS_CONFIG[status].color}`}
                                                >
                                                    {status === 'Waiting' && (
                                                        <Clock className="w-3 h-3" />
                                                    )}
                                                    {status === 'Called' && (
                                                        <CheckCircle2 className="w-3 h-3" />
                                                    )}
                                                    {status === 'Missed' && (
                                                        <AlertCircle className="w-3 h-3" />
                                                    )}
                                                    <span>{STATUS_CONFIG[status].label}</span>
                                                </div>

                                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs text-slate-300 bg-slate-800/80 border border-slate-700">
                                                    <Users className="w-3 h-3 text-cyan-300" />
                                                    <span>
                                                        {t.waitingAhead}{' '}
                                                        {t.waitingAhead === 1
                                                            ? 'person'
                                                            : 'people'}{' '}
                                                        ahead
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="text-[0.72rem] text-slate-500">
                                                Created:{' '}
                                                {t.CreatedDateTime
                                                    ? (() => {
                                                          const createdAt = new Date(
                                                              t.CreatedDateTime,
                                                          );
                                                          return `${formatManilaDate(createdAt, {
                                                              year: 'numeric',
                                                              month: 'short',
                                                              day: '2-digit',
                                                          })} ${formatManilaTime(createdAt)}`;
                                                      })()
                                                    : '—'}
                                            </div>
                                        </section>

                                        <aside className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
                                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-[0.2em] mb-1">
                                                What to expect
                                            </p>
                                            <ul className="space-y-3 text-sm text-slate-300">
                                                <li className="flex gap-3">
                                                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-cyan-400" />
                                                    <span>
                                                        Keep this page open. It will reflect when your ticket
                                                        status changes to{' '}
                                                        <span className="font-semibold text-emerald-300">
                                                            Now Serving
                                                        </span>
                                                        .
                                                    </span>
                                                </li>
                                                <li className="flex gap-3">
                                                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-cyan-400" />
                                                    <span>
                                                        When called, proceed to the display screen and listen
                                                        for your ticket number and counter assignment.
                                                    </span>
                                                </li>
                                                <li className="flex gap-3">
                                                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-cyan-400" />
                                                    <span>
                                                        If you miss your turn, your status will change to{' '}
                                                        <span className="font-semibold text-rose-300">
                                                            Missed
                                                        </span>{' '}
                                                        and you may need to get a new ticket.
                                                    </span>
                                                </li>
                                            </ul>

                                            <div className="mt-2 text-[0.7rem] text-slate-500">
                                                For assistance, please approach the nearest service counter.
                                            </div>
                                        </aside>
                                    </div>
                                )}
                            </div>
                        </main>
                    </div>
                </div>
            </>
        );
    }

    return (
        <GuestLayout>
            <Head title="Ticket" />

            <div className="mx-auto max-w-3xl px-4 py-10">
                <div className="text-2xl font-semibold text-foreground">
                    Get Your Queue Ticket
                </div>
                <div className="mt-1 text-sm text-muted-foreground">
                    Select a department and service to generate your ticket.
                </div>

                {loading && (
                    <div className="mt-8 rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
                        Loading…
                    </div>
                )}

                {error && (
                    <div className="mt-8 rounded-lg border border-destructive/50 bg-destructive/10 p-6 text-sm text-destructive">
                        {error}
                    </div>
                )}

                <div className="mt-8 space-y-6 rounded-lg border border-border bg-card p-6">
                    <div>
                        <div className="text-sm font-medium text-foreground">
                            Department
                        </div>
                        <select
                            className="mt-2 w-full rounded-md border-input bg-background text-foreground shadow-sm focus:border-ring focus:ring-ring"
                            value={departmentId ?? ''}
                            onChange={(e) =>
                                setDepartmentId(
                                    e.target.value
                                        ? Number(e.target.value)
                                        : null,
                                )
                            }
                        >
                            <option value="">Select department</option>
                            {departments.map((d) => (
                                <option key={d.id} value={d.id}>
                                    {d.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <div className="flex items-center justify-between gap-3">
                            <div className="text-sm font-medium text-foreground">
                                Service
                            </div>
                            {selectedDepartment && (
                                <div className="text-xs text-muted-foreground">
                                    {selectedDepartment.name}
                                </div>
                            )}
                        </div>
                        <select
                            className="mt-2 w-full rounded-md border-input bg-background text-foreground shadow-sm focus:border-ring focus:ring-ring disabled:bg-muted disabled:text-muted-foreground"
                            value={serviceId ?? ''}
                            onChange={(e) =>
                                setServiceId(
                                    e.target.value
                                        ? Number(e.target.value)
                                        : null,
                                )
                            }
                            disabled={!departmentId || services.length === 0}
                        >
                            <option value="">
                                {departmentId
                                    ? 'Select service'
                                    : 'Select department first'}
                            </option>
                            {services.map((s) => (
                                <option key={s.ServiceID} value={s.ServiceID}>
                                    {s.Name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        className="inline-flex w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                        onClick={onGenerate}
                        disabled={!serviceId || submitting}
                    >
                        {submitting ? 'Generating…' : 'Generate Ticket'}
                    </button>
                </div>

                {ticket && (
                    <div className="mt-8 rounded-lg border border-border bg-card p-6">
                        <div className="text-sm text-muted-foreground">
                            Generated Ticket
                        </div>
                        <div className="mt-2 text-3xl font-semibold text-foreground">
                            {ticket.departmentName} • {ticket.serviceName}
                        </div>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <div className="rounded-lg bg-muted/30 p-4 border border-border">
                                <div className="text-xs text-muted-foreground">
                                    Ticket Number
                                </div>
                                <div className="mt-1 text-2xl font-semibold text-foreground">
                                    {ticket.ticketNumber}
                                </div>
                            </div>
                            <div className="rounded-lg bg-muted/30 p-4 border border-border">
                                <div className="text-xs text-muted-foreground">
                                    People waiting now
                                </div>
                                <div className="mt-1 text-2xl font-semibold text-foreground">
                                    {ticket.waiting}
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 rounded-lg bg-muted/30 p-4 border border-border">
                            <div className="text-xs text-muted-foreground">
                                Token (for status)
                            </div>
                            <div className="mt-1 break-all font-mono text-sm text-foreground">
                                {ticket.token}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </GuestLayout>
    );
}
