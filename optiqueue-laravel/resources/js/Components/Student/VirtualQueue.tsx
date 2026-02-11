import { useEffect, useMemo, useState } from 'react';
import {
    Ticket,
    ChevronRight,
    Search,
    ArrowLeft,
    Clock,
    X,
    Zap,
} from 'lucide-react';
import { Link, usePage } from '@inertiajs/react';
import Button from '@/Components/ui/Button';
import Modal from '@/Components/Modal';
import axios from 'axios';

interface Department {
    id: number;
    name: string;
    count: number;
    icon: string;
    color: string;
}

interface VirtualQueueProps {
    credits: number;
    departments: Department[];
    isSuspended?: boolean;
    suspendedUntil?: string;
    suspensionReason?: string;
}

export default function VirtualQueue({ credits, departments, isSuspended = false, suspendedUntil, suspensionReason }: VirtualQueueProps) {
    const page: any = usePage();
    const userId: number | null = page?.props?.auth?.user?.id ?? null;

    const [creditsLeft, setCreditsLeft] = useState<number>(credits);
    const [creditsPct, setCreditsPct] = useState(0);
    const [query, setQuery] = useState('');
    const [openDeptId, setOpenDeptId] = useState<number | null>(null);
    const [servicesByDept, setServicesByDept] = useState<Record<number, any[] | null>>({});
    const [loadingDeptId, setLoadingDeptId] = useState<number | null>(null);

    const [confirm, setConfirm] = useState<{
        dept: Department;
        service: { id: number; name: string; prefix: string; instructions: string };
    } | null>(null);
    const [joining, setJoining] = useState(false);
    const [joinError, setJoinError] = useState<string | null>(null);

    const [success, setSuccess] = useState<{
        ticketNumber: string;
        preferredPrefix: string;
        ticketDisplay: string;
        departmentName: string;
        serviceName: string;
        position: number;
        waitingAhead: number;
        joinedAtLabel: string;
    } | null>(null);

    const isBlocked = isSuspended || creditsLeft <= 0;

    useEffect(() => {
        const nextPct = Math.max(0, Math.min(100, (creditsLeft / 5) * 100));
        if (typeof window === 'undefined') {
            setCreditsPct(nextPct);
            return;
        }
        const id = window.requestAnimationFrame(() => setCreditsPct(nextPct));
        return () => window.cancelAnimationFrame(id);
    }, [creditsLeft]);

    const filteredDepartments = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return departments;
        return departments.filter((d) => d.name.toLowerCase().includes(q));
    }, [departments, query]);

    const loadDeptServices = async (deptId: number) => {
        if (Object.prototype.hasOwnProperty.call(servicesByDept, deptId) && servicesByDept[deptId] !== null) {
            return;
        }
        setLoadingDeptId(deptId);
        try {
            const res = await axios.get('/api/services', {
                params: { departmentId: deptId },
                timeout: 8000,
            });
            const rows: any[] = res.data?.services ?? [];
            const mapped = rows
                .filter((s) => String(s?.status ?? '') === 'Active')
                .map((s) => ({
                    id: Number(s.ServiceID),
                    name: String(s.Name ?? ''),
                    prefix: String(s.Prefix ?? ''),
                    instructions: String(s.Instructions ?? ''),
                }))
                .filter((s) => !!s.id && !!s.name);
            setServicesByDept((prev) => ({ ...prev, [deptId]: mapped }));
        } catch {
            setServicesByDept((prev) => ({ ...prev, [deptId]: null }));
        } finally {
            setLoadingDeptId(null);
        }
    };

    const toggleDept = async (deptId: number) => {
        setOpenDeptId((prev) => (prev === deptId ? null : deptId));
        await loadDeptServices(deptId);
    };

    const startConfirm = (dept: Department, service: any) => {
        setJoinError(null);
        setConfirm({
            dept,
            service: {
                id: service.id,
                name: service.name,
                prefix: service.prefix,
                instructions: service.instructions,
            },
        });
    };

    const submitJoin = async () => {
        if (!confirm) return;
        if (!userId) {
            setJoinError('Please sign in again.');
            return;
        }
        if (isSuspended) {
            setJoinError(suspensionReason || 'Your account is suspended.');
            return;
        }
        if (creditsLeft <= 0) {
            setJoinError('No credits remaining today.');
            return;
        }
        setJoining(true);
        setJoinError(null);
        try {
            const res = await axios.post('/api/queue/generate-ticket', {
                serviceid: confirm.service.id,
                userId,
            });
            const ticketNumber = String(res.data?.ticketNumber ?? '');
            const preferredPrefix = String(
                res.data?.preferredPrefix ?? confirm.service.prefix ?? '',
            );
            const ticketDisplay = String(
                res.data?.ticketDisplay ?? `${preferredPrefix}${ticketNumber}`,
            );
            const position = Number(res.data?.waiting ?? 0);
            const waitingAhead = Math.max(position - 1, 0);
            const joinedAtLabel = new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
            });
            setCreditsLeft((v) => Math.max(v - 1, 0));
            setConfirm(null);
            setSuccess({
                ticketNumber,
                preferredPrefix,
                ticketDisplay,
                departmentName: String(res.data?.departmentName ?? confirm.dept.name),
                serviceName: String(res.data?.serviceName ?? confirm.service.name),
                position,
                waitingAhead,
                joinedAtLabel,
            });

            if (typeof window !== 'undefined' && (window as any).refreshRecentTickets) {
                (window as any).refreshRecentTickets();
            }
        } catch (e: any) {
            const msg =
                e?.response?.data?.message ||
                e?.response?.data?.error ||
                e?.message ||
                'Failed to join queue';
            setJoinError(String(msg));
        } finally {
            setJoining(false);
        }
    };

    return (
        <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                        <Ticket className="h-5 w-5 text-foreground" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-lg text-foreground">Join a Queue</h3>
                        <p className="text-sm text-muted-foreground">
                            Select service to get ticket
                        </p>
                    </div>
                </div>
                <Link
                    href="/public-queue"
                    className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                >
                    Live Queue <ChevronRight className="h-3 w-3" />
                </Link>
            </div>

            {isBlocked ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/20">
                        <X className="h-6 w-6 text-destructive" />
                    </div>
                    <h3 className="mb-1 font-bold text-destructive">
                        {isSuspended ? 'Account Suspended' : 'No Credits Remaining'}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                        {isSuspended
                            ? (suspensionReason || 'Your account has been suspended due to missed queues.')
                            : 'You have used all your queue credits for today. Please come back tomorrow.'}
                    </p>
                    {isSuspended && suspendedUntil && (
                        <div className="mt-3 rounded-lg border border-border bg-muted p-2 text-xs font-medium text-muted-foreground">
                            Suspended until: {new Date(suspendedUntil).toLocaleString()}
                        </div>
                    )}
                </div>
            ) : (
                <>
                    <div className="mb-6 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search departments or services..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            className="w-full bg-background border border-border rounded-lg py-3 pl-10 pr-4 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                        />
                    </div>

                    <div className="space-y-3">
                        {confirm ? (
                            <div className="rounded-xl border border-border bg-background p-5">
                                <button
                                    type="button"
                                    onClick={() => setConfirm(null)}
                                    className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    Back
                                </button>

                                <div className="mb-4">
                                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                        Confirm Queue Entry
                                    </div>
                                    <div className="mt-1 text-sm text-muted-foreground">
                                        Review your selection carefully
                                    </div>
                                </div>

                                <div className="rounded-xl border border-border bg-card p-4">
                                    <div className="grid gap-3">
                                        <div>
                                            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                                Department
                                            </div>
                                            <div className="mt-1 text-sm font-semibold text-foreground">
                                                {confirm.dept.name}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                                Service
                                            </div>
                                            <div className="mt-1 text-sm font-semibold text-foreground">
                                                {confirm.service.name}
                                            </div>
                                        </div>
                                        {confirm.service.instructions ? (
                                            <div>
                                                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                                    Instructions
                                                </div>
                                                <div className="mt-2 rounded-lg border border-border bg-background px-3 py-2 text-sm text-muted-foreground">
                                                    {confirm.service.instructions}
                                                </div>
                                            </div>
                                        ) : null}

                                        <div className="mt-2 flex items-center justify-between rounded-lg bg-muted px-3 py-2">
                                            <div>
                                                <div className="text-xs font-semibold text-foreground">
                                                    Credit Usage
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {creditsLeft} credits remaining today
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-xs text-muted-foreground">
                                                    1
                                                </div>
                                                <div className="text-[10px] text-muted-foreground">
                                                    credit
                                                </div>
                                            </div>
                                        </div>

                                        {joinError ? (
                                            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                                {joinError}
                                            </div>
                                        ) : null}
                                    </div>
                                </div>

                                <div className="mt-4 grid grid-cols-2 gap-3">
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        className="w-full"
                                        onClick={() => setConfirm(null)}
                                        disabled={joining}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        type="button"
                                        className="w-full"
                                        onClick={submitJoin}
                                        disabled={joining || creditsLeft <= 0}
                                    >
                                        {joining ? 'Joining...' : 'Join Queue'}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            filteredDepartments.map((dept) => {
                                const open = openDeptId === dept.id;
                                const servicesState = servicesByDept[dept.id];
                                const services = Array.isArray(servicesState) ? servicesState : [];
                                const loadFailed = servicesState === null;
                                const loading = loadingDeptId === dept.id;

                                return (
                                    <div
                                        key={dept.id}
                                        className="rounded-xl border border-border bg-background"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => void toggleDept(dept.id)}
                                            className="group flex w-full items-center justify-between p-4 transition-all hover:bg-muted"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div
                                                    className={`h-10 w-10 rounded-lg ${dept.color} flex items-center justify-center font-bold text-white`}
                                                >
                                                    {dept.icon}
                                                </div>
                                                <div className="text-left">
                                                    <h4 className="font-semibold text-sm text-foreground">
                                                        {dept.name}
                                                    </h4>
                                                    <p className="text-xs text-muted-foreground">
                                                        {dept.count} services available
                                                    </p>
                                                </div>
                                            </div>
                                            <ChevronRight
                                                className={
                                                    'h-5 w-5 text-muted-foreground transition-transform ' +
                                                    (open ? 'rotate-90' : '')
                                                }
                                            />
                                        </button>

                                        {open ? (
                                            <div className="border-t border-border p-4">
                                                {loading ? (
                                                    <div className="text-sm text-muted-foreground">
                                                        Loading services...
                                                    </div>
                                                ) : loadFailed ? (
                                                    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
                                                        <div>Failed to load services.</div>
                                                        <button
                                                            type="button"
                                                            className="text-xs font-semibold text-foreground hover:underline"
                                                            onClick={() => void loadDeptServices(dept.id)}
                                                        >
                                                            Retry
                                                        </button>
                                                    </div>
                                                ) : services.length === 0 ? (
                                                    <div className="text-sm text-muted-foreground">
                                                        No active services.
                                                    </div>
                                                ) : (
                                                    <div className="space-y-3">
                                                        {services.map((svc) => (
                                                            <div
                                                                key={svc.id}
                                                                className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3"
                                                            >
                                                                <div className="flex items-center gap-3">
                                                                    <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center text-xs font-bold text-foreground">
                                                                        {String(svc.prefix || dept.icon).slice(0, 3).toUpperCase()}
                                                                    </div>
                                                                    <div>
                                                                        <div className="text-sm font-semibold text-foreground">
                                                                            {svc.name}
                                                                        </div>
                                                                        {svc.instructions ? (
                                                                            <div className="text-xs text-muted-foreground">
                                                                                {svc.instructions}
                                                                            </div>
                                                                        ) : null}
                                                                    </div>
                                                                </div>
                                                                <Button
                                                                    type="button"
                                                                    onClick={() => startConfirm(dept, svc)}
                                                                    disabled={creditsLeft <= 0}
                                                                >
                                                                    Join
                                                                </Button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ) : null}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </>
            )}

            <div className="mt-6 rounded-2xl border border-border bg-card p-6">
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                            <Zap className="h-4 w-4" />
                            Daily Credits
                        </div>
                        <div className="mt-6">
                            <div className="text-5xl font-bold tracking-tight text-foreground">
                                {creditsLeft}
                            </div>
                            <div className="mt-1 text-xs text-muted-foreground">
                                remaining today
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                        <div className="relative h-12 w-12 flex items-center justify-center">
                            <svg className="absolute h-full w-full rotate-[-90deg]" viewBox="0 0 36 36">
                                <path
                                    className="text-muted/30"
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                />
                                <path
                                    className="text-muted-foreground/60 transition-all duration-1000 ease-out"
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeDasharray={`${creditsPct}, 100`}
                                />
                            </svg>
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                            Resets daily at midnight
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                            {creditsLeft}/5 credits
                        </div>
                    </div>
                </div>
            </div>

            <Modal
                show={!!success}
                maxWidth="2xl"
                closeable={true}
                onClose={() => setSuccess(null)}
            >
                <div className="relative overflow-hidden p-6 bg-background text-foreground">
                    <button
                        type="button"
                        onClick={() => setSuccess(null)}
                        className="absolute right-4 top-4 z-50 rounded-full bg-black/20 p-2 text-white hover:bg-black/40 backdrop-blur-sm transition-colors"
                    >
                        <X className="h-4 w-4" />
                    </button>

                    <div className="relative -m-6 mb-4 overflow-hidden rounded-t-lg bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-500 dark:from-blue-600 dark:via-indigo-600 dark:to-purple-600 px-6 py-6 text-center">
                        <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-3xl" />
                        <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/10 rounded-full blur-3xl" />
                        <div className="relative text-xl font-black text-white drop-shadow">
                            Queue Joined Successfully
                        </div>
                        <div className="relative mt-1 flex items-center justify-center gap-2 text-xs text-white/90 font-medium">
                            <span className="h-2 w-2 rounded-full bg-white" />
                            Live updates
                        </div>
                    </div>

                    <div className="mt-2">
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-10 text-center">
                            <div className="text-[10px] sm:text-sm font-bold uppercase tracking-widest text-primary mb-3">
                                Your Ticket
                            </div>
                            <div className="text-5xl sm:text-7xl font-black tracking-tighter bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 dark:from-blue-400 dark:via-purple-400 dark:to-pink-400 bg-clip-text text-transparent drop-shadow-lg">
                                {success?.ticketDisplay ?? ''}
                            </div>
                            <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                                Active in queue
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-border bg-card p-4">
                            <div className="text-xs text-blue-600 dark:text-blue-400">
                                Position
                            </div>
                            <div className="mt-1 text-3xl font-black text-foreground">
                                #{success?.position ?? 0}
                            </div>
                        </div>
                        <div className="rounded-xl border border-border bg-card p-4">
                            <div className="text-xs text-orange-600 dark:text-orange-400">
                                Ahead
                            </div>
                            <div className="mt-1 text-3xl font-black text-foreground">
                                {success?.waitingAhead ?? 0}
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 rounded-lg border-2 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950 p-3 text-center text-sm font-bold text-blue-700 dark:text-blue-300">
                        {(success?.waitingAhead ?? 0) === 0
                            ? "You're next!"
                            : `${success?.waitingAhead ?? 0} ${(success?.waitingAhead ?? 0) === 1 ? 'person' : 'people'} ahead`}
                    </div>

                    {(success?.waitingAhead ?? 0) <= 3 ? (
                        <div className="mt-3 relative overflow-hidden rounded-lg border-2 border-yellow-500/30 dark:border-yellow-600/30 bg-yellow-50 dark:bg-yellow-950 p-3 shadow-md">
                            <div className="flex items-start gap-3">
                                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-yellow-100 dark:bg-yellow-900 shadow-sm">
                                    <Clock className="h-4 w-4 text-yellow-700 dark:text-yellow-200" />
                                </div>
                                <div className="flex-1">
                                    <div className="mb-0.5 text-sm font-black text-yellow-950 dark:text-yellow-50">
                                        {(success?.waitingAhead ?? 0) <= 1
                                            ? "You're Next!"
                                            : 'Almost Your Turn'}
                                    </div>
                                    <div className="text-xs leading-relaxed text-yellow-900/80 dark:text-yellow-100/80 font-medium">
                                        Stay near the counter area.
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : null}

                    <div className="mt-4 rounded-xl border border-border bg-card p-4 text-sm">
                        <div className="flex items-center justify-between py-1">
                            <div className="text-muted-foreground">Department</div>
                            <div className="font-semibold text-foreground">
                                {success?.departmentName ?? ''}
                            </div>
                        </div>
                        <div className="flex items-center justify-between py-1">
                            <div className="text-muted-foreground">Service</div>
                            <div className="font-semibold text-foreground">
                                {success?.serviceName ?? ''}
                            </div>
                        </div>
                        <div className="flex items-center justify-between py-1">
                            <div className="text-muted-foreground">Joined</div>
                            <div className="font-semibold text-foreground">
                                {success?.joinedAtLabel ?? ''}
                            </div>
                        </div>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
