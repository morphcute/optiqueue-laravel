import Modal from '@/Components/Modal';
import { cn } from '@/lib/utils';
import {
    AlertCircle,
    Bell,
    CheckCircle2,
    Clock,
    Package,
    Sparkles,
    TrendingUp,
    Users,
    X,
    XCircle,
    Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { formatManilaTime } from '@/lib/time';

type TicketStatus = {
    ticketId: number;
    ticketNumber: string;
    departmentName: string;
    serviceName: string;
    totalWaiting: number;
    position: number;
    waitingAhead: number;
    createdAt: string;
    ticketStatus?: string;
};

type Props = {
    ticketId: number | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export default function StudentTicketDialog({ ticketId, open, onOpenChange }: Props) {
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<TicketStatus | null>(null);

    const closeDialog = (next: boolean) => {
        if (!next) {
            setStatus(null);
        }
        onOpenChange(next);
    };

    useEffect(() => {
        if (!open || ticketId == null) return;

        const loadOnce = async () => {
            setLoading(true);
            try {
                const res = await axios.get('/api/student/ticket-status', {
                    params: { ticketId },
                    timeout: 8000,
                });
                if (res.data?.status === 'success') {
                    setStatus({
                        ticketId: res.data.ticketId,
                        ticketNumber: res.data.ticketNumber,
                        departmentName: res.data.departmentName,
                        serviceName: res.data.serviceName,
                        totalWaiting: res.data.totalWaiting,
                        position: res.data.position,
                        waitingAhead: res.data.waitingAhead,
                        createdAt: res.data.createdAt,
                        ticketStatus: res.data.ticketStatus,
                    });
                }
            } finally {
                setLoading(false);
            }
        };

        void loadOnce();

        const interval = setInterval(() => {
            if (document.visibilityState !== 'visible') return;
            void loadOnce();
        }, 1500);

        return () => clearInterval(interval);
    }, [open, ticketId]);

    const derived = useMemo(() => {
        const s = String(status?.ticketStatus ?? 'waiting');
        const isYourTurn = s === 'serving';
        const isCompleted = s === 'completed';
        const isCanceled = s === 'canceled';
        const isNoShow = s === 'no_show';
        const isCalled = s === 'called';

        if (isCompleted) {
            return {
                gradient:
                    'from-emerald-500 via-teal-500 to-cyan-500 dark:from-emerald-600 dark:via-teal-600 dark:to-cyan-600',
                icon: CheckCircle2,
                message: 'Ticket Completed Successfully',
            };
        }
        if (isCanceled) {
            return {
                gradient:
                    'from-slate-500 via-slate-600 to-slate-700 dark:from-slate-600 dark:via-slate-700 dark:to-slate-800',
                icon: XCircle,
                message: 'Ticket Canceled',
            };
        }
        if (isNoShow) {
            return {
                gradient:
                    'from-red-500 via-rose-500 to-pink-500 dark:from-red-600 dark:via-rose-600 dark:to-pink-600',
                icon: AlertCircle,
                message: 'Marked as No-Show',
            };
        }
        if (isYourTurn) {
            return {
                gradient:
                    'from-emerald-500 via-green-500 to-teal-500 dark:from-emerald-600 dark:via-green-600 dark:to-teal-600',
                icon: Sparkles,
                message: "You're Being Served Now!",
            };
        }
        if (isCalled) {
            return {
                gradient:
                    'from-purple-500 via-violet-500 to-indigo-500 dark:from-purple-600 dark:via-violet-600 dark:to-indigo-600',
                icon: Bell,
                message: "You've Been Called!",
            };
        }
        return {
            gradient:
                'from-blue-500 via-indigo-500 to-purple-500 dark:from-blue-600 dark:via-indigo-600 dark:to-purple-600',
            icon: Clock,
            message: 'Waiting in Queue',
        };
    }, [status?.ticketStatus]);

    const createdAtLabel = useMemo(() => {
        if (!status?.createdAt) return '';
        const d = new Date(status.createdAt);
        if (Number.isNaN(d.getTime())) return '';
        return d.toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    }, [status?.createdAt]);

    const StatusIcon = derived.icon;

    return (
        <Modal show={open} maxWidth="md" closeable={true} closeOnOverlayClick={false} onClose={() => closeDialog(false)}>
            <div className="relative overflow-hidden rounded-2xl border border-border bg-background text-foreground shadow-2xl">
                <div
                    className={cn(
                        'relative bg-gradient-to-br px-5 py-5 text-center overflow-hidden',
                        derived.gradient,
                    )}
                >
                    <button
                        type="button"
                        onClick={() => closeDialog(false)}
                        className="absolute right-3 top-3 z-50 rounded-full bg-black p-2 text-white transition-colors"
                    >
                        <X className="h-4 w-4" />
                    </button>

                    <div className="relative flex flex-col items-center gap-2">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white bg-black shadow-lg">
                            <StatusIcon className="h-6 w-6 text-white" />
                        </div>
                        <div className="text-lg font-black text-white drop-shadow-lg">
                            {derived.message}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-white font-medium">
                            <span className="relative flex h-2 w-2">
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-white shadow-lg" />
                            </span>
                            Live updates
                        </div>
                    </div>
                </div>

                <div className="p-5 bg-background">
                    {loading && !status ? (
                        <div className="flex flex-col items-center justify-center py-12">
                            <div className="h-12 w-12 rounded-full border-4 border-border animate-spin border-t-primary" />
                            <div className="mt-3 text-xs font-bold text-muted-foreground">
                                Loading...
                            </div>
                        </div>
                    ) : !status ? (
                        <div className="rounded-xl border border-border bg-card p-8 text-center">
                            <AlertCircle className="mx-auto mb-3 h-12 w-12 text-muted-foreground" />
                            <div className="mb-1 font-bold text-foreground">
                                Ticket Not Available
                            </div>
                            <div className="text-xs text-muted-foreground">
                                This ticket may have expired or been removed.
                            </div>
                        </div>
                    ) : (
                        (() => {
                            const s = String(status.ticketStatus ?? 'waiting');
                            const isYourTurn = s === 'serving';
                            const isCompleted = s === 'completed';
                            const isCanceled = s === 'canceled';
                            const isNoShow = s === 'no_show';
                            const isCalled = s === 'called';
                            const isNearTurn =
                                !isYourTurn &&
                                !isCompleted &&
                                !isCanceled &&
                                !isNoShow &&
                                !isCalled &&
                                status.waitingAhead <= 3 &&
                                status.waitingAhead > 0;

                            const statusMessage =
                                status.waitingAhead === 0 &&
                                !isCompleted &&
                                !isCanceled &&
                                !isNoShow &&
                                !isYourTurn &&
                                !isCalled
                                    ? "You're next!"
                                    : isYourTurn
                                      ? 'Proceed to counter'
                                      : isCalled
                                        ? 'Head to counter now'
                                        : isCompleted
                                          ? 'Completed'
                                          : isCanceled
                                            ? 'Canceled'
                                            : isNoShow
                                              ? 'Missed turn'
                                              : `${status.waitingAhead} ${status.waitingAhead === 1 ? 'person' : 'people'} ahead`;

                            const barMessage = isCompleted
                                ? 'Completed'
                                : isCanceled
                                  ? 'Canceled'
                                  : isNoShow
                                    ? 'Missed turn'
                                    : isYourTurn
                                      ? 'Proceed to counter'
                                      : isCalled
                                        ? 'Head to counter now'
                                        : status.waitingAhead === 0
                                          ? "You're next!"
                                          : `${status.waitingAhead} ${status.waitingAhead === 1 ? 'person' : 'people'} ahead`;

                            const barClass = isCompleted
                                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                : isCanceled
                                  ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                                  : isNoShow
                                    ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300'
                                    : isYourTurn || isCalled
                                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                      : 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300';

                            const ticketDigits = status.ticketNumber;

                            const showWarning =
                                !isCompleted &&
                                !isCanceled &&
                                !isNoShow &&
                                !isYourTurn &&
                                !isCalled &&
                                status.waitingAhead <= 3;

                            return (
                                <div className="space-y-4">
                                    <div className="relative">
                                        <div className="relative rounded-xl border border-border bg-card p-6 shadow-xl text-center">
                                            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-primary flex items-center justify-center gap-1.5 mb-2">
                                                <Zap className="h-3 w-3" />
                                                Ticket
                                            </div>
                                            <div className="font-mono text-4xl font-black tracking-wider text-foreground">
                                                {ticketDigits}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-2">
                                        <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 dark:from-blue-600 dark:to-cyan-600 p-[2px] shadow-md">
                                            <div className="rounded-lg bg-background p-3 text-center h-full">
                                                <div className="flex items-center justify-center gap-0.5 mb-1">
                                                    <TrendingUp className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                                                    <div className="text-[9px] font-black uppercase tracking-wide text-blue-600 dark:text-blue-400">
                                                        Position
                                                    </div>
                                                </div>
                                                <div className="text-2xl font-black text-blue-700 dark:text-blue-300">
                                                    #{status.position || 0}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-orange-500 to-amber-500 dark:from-orange-600 dark:to-amber-600 p-[2px] shadow-md">
                                            <div className="rounded-lg bg-background p-3 text-center h-full">
                                                <div className="flex items-center justify-center gap-0.5 mb-1">
                                                    <Users className="h-3 w-3 text-orange-600 dark:text-orange-400" />
                                                    <div className="text-[9px] font-black uppercase tracking-wide text-orange-600 dark:text-orange-400">
                                                        Ahead
                                                    </div>
                                                </div>
                                                <div
                                                    className={cn(
                                                        'text-2xl font-black',
                                                        status.waitingAhead === 0
                                                            ? 'text-emerald-700 dark:text-emerald-300'
                                                            : 'text-orange-700 dark:text-orange-300',
                                                    )}
                                                >
                                                    {status.waitingAhead}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 dark:from-purple-600 dark:to-pink-600 p-[2px] shadow-md">
                                            <div className="rounded-lg bg-background p-3 text-center h-full">
                                                <div className="flex items-center justify-center gap-0.5 mb-1">
                                                    <Users className="h-3 w-3 text-purple-600 dark:text-purple-400" />
                                                    <div className="text-[9px] font-black uppercase tracking-wide text-purple-600 dark:text-purple-400">
                                                        Total
                                                    </div>
                                                </div>
                                                <div className="text-2xl font-black text-purple-700 dark:text-purple-300">
                                                    {status.totalWaiting}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className={cn('rounded-lg border-2 p-3 text-center text-sm font-bold', barClass)}>
                                        {barMessage}
                                    </div>

                                    {showWarning ? (
                                        <div className="relative overflow-hidden rounded-lg border-2 border-yellow-500 dark:border-yellow-600 bg-yellow-50 dark:bg-yellow-950 p-3 shadow-md">
                                            <div className="flex items-start gap-3">
                                                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-yellow-100 dark:bg-yellow-900 shadow-sm">
                                                    <Clock className="h-4 w-4 text-yellow-700 dark:text-yellow-200" />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="mb-0.5 text-sm font-black text-yellow-950 dark:text-yellow-50">
                                                        {status.waitingAhead <= 1
                                                            ? "You're Next!"
                                                            : 'Almost Your Turn'}
                                                    </div>
                                                    <div className="text-xs leading-relaxed text-yellow-900 dark:text-yellow-100 font-medium">
                                                        Stay near the counter area.
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ) : null}

                                    <div className="rounded-lg border border-border bg-card p-4 shadow-md">
                                        <div className="flex items-center gap-2 border-b border-border pb-2 mb-3">
                                            <div className="h-6 w-6 rounded-md bg-muted flex items-center justify-center">
                                                <Package className="h-3.5 w-3.5 text-primary" />
                                            </div>
                                            <span className="text-xs font-black uppercase tracking-wide text-foreground">
                                                Details
                                            </span>
                                        </div>

                                        <div className="space-y-2 text-xs">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-muted-foreground font-medium">
                                                    Department
                                                </span>
                                                <span className="max-w-[60%] truncate text-right font-bold text-foreground">
                                                    {status.departmentName}
                                                </span>
                                            </div>

                                            <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-muted-foreground font-medium">
                                                    Service
                                                </span>
                                                <span className="max-w-[60%] truncate text-right font-bold text-foreground">
                                                    {status.serviceName}
                                                </span>
                                            </div>

                                            <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

                                            <div className="flex items-center justify-between gap-2">
                                                <span className="flex items-center gap-1 text-muted-foreground font-medium">
                                                    <Clock className="h-3 w-3" />
                                                    Joined
                                                </span>
                                                <span className="text-[11px] font-bold text-muted-foreground">
                                                    {formatManilaTime(new Date(status.createdAt))}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()
                    )}
                </div>
            </div>
        </Modal>
    );
}
