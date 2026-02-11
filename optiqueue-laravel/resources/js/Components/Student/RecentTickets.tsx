import Button from '@/Components/ui/Button';
import StudentTicketDialog from '@/Components/Student/StudentTicketDialog';
import { cn } from '@/lib/utils';
import { Building2, ChevronRight, Clock, Ticket as TicketIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

type RecentTicket = {
    id: number;
    ticketNumber: string;
    serviceName: string;
    departmentName: string;
    createdAt: string;
    position?: number;
    waiting?: number;
    status?:
        | 'waiting'
        | 'called'
        | 'serving'
        | 'completed'
        | 'no_show'
        | 'canceled'
        | string;
};

type Props = {
    tickets: Array<{
        id: number;
        ticket_number: string;
        service_name: string;
        department_name: string;
        created_at: string;
        position?: number;
        status?: string;
    }>;
};

export default function RecentTickets({ tickets }: Props) {
    const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [enhancedTickets, setEnhancedTickets] = useState<RecentTicket[]>([]);
    const [showAll, setShowAll] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const normalizedFromProps = useMemo<RecentTicket[]>(() => {
        return (tickets ?? []).map((t) => ({
            id: t.id,
            ticketNumber: t.ticket_number,
            serviceName: t.service_name,
            departmentName: t.department_name,
            createdAt: t.created_at,
            position: t.position,
            status: t.status,
        }));
    }, [tickets]);

    const fetchRecentTickets = async () => {
        try {
            const res = await axios.get<RecentTicket[]>('/api/student/recent-tickets', {
                timeout: 8000,
            });
            setEnhancedTickets(res.data ?? []);
        } catch {
            return;
        }
    };

    useEffect(() => {
        setEnhancedTickets(normalizedFromProps);
        setIsRefreshing(false);
    }, [normalizedFromProps]);

    useEffect(() => {
        (window as any).refreshRecentTickets = () => {
            setIsRefreshing(true);
            void fetchRecentTickets().finally(() => {
                setTimeout(() => setIsRefreshing(false), 500);
            });
        };
        return () => {
            delete (window as any).refreshRecentTickets;
        };
    }, []);

    useEffect(() => {
        void fetchRecentTickets();
        let interval: any = null;
        const tick = async () => {
            if (document.visibilityState !== 'visible') return;
            await fetchRecentTickets();
        };
        interval = setInterval(tick, 5000);
        return () => clearInterval(interval);
    }, []);

    const openTicket = (id: number) => {
        setSelectedTicketId(id);
        setDialogOpen(true);
    };

    const getStatusConfig = (status?: string) => {
        switch (status) {
            case 'called':
                return {
                    label: 'Called',
                    bgColor: 'bg-purple-50 dark:bg-purple-900/10',
                    borderColor: 'border-purple-200 dark:border-purple-800',
                    textColor: 'text-purple-700 dark:text-purple-300',
                    iconColor: 'text-purple-600 dark:text-purple-400',
                    pulse: true,
                };
            case 'serving':
                return {
                    label: 'Serving',
                    bgColor: 'bg-emerald-50 dark:bg-emerald-900/10',
                    borderColor: 'border-emerald-200 dark:border-emerald-800',
                    textColor: 'text-emerald-700 dark:text-emerald-300',
                    iconColor: 'text-emerald-600 dark:text-emerald-400',
                    pulse: true,
                };
            case 'completed':
                return {
                    label: 'Completed',
                    bgColor: 'bg-slate-50 dark:bg-slate-900/30',
                    borderColor: 'border-slate-200 dark:border-slate-800',
                    textColor: 'text-slate-600 dark:text-slate-400',
                    iconColor: 'text-slate-500 dark:text-slate-500',
                    pulse: false,
                };
            case 'no_show':
                return {
                    label: 'No Show',
                    bgColor: 'bg-red-50 dark:bg-red-900/10',
                    borderColor: 'border-red-200 dark:border-red-800',
                    textColor: 'text-red-700 dark:text-red-300',
                    iconColor: 'text-red-600 dark:text-red-400',
                    pulse: false,
                };
            case 'canceled':
                return {
                    label: 'Canceled',
                    bgColor: 'bg-slate-50 dark:bg-slate-900/30',
                    borderColor: 'border-slate-200 dark:border-slate-800',
                    textColor: 'text-slate-600 dark:text-slate-400',
                    iconColor: 'text-slate-500 dark:text-slate-500',
                    pulse: false,
                };
            default:
                return {
                    label: 'Waiting',
                    bgColor: 'bg-blue-50 dark:bg-blue-900/10',
                    borderColor: 'border-blue-200 dark:border-blue-800',
                    textColor: 'text-blue-700 dark:text-blue-300',
                    iconColor: 'text-blue-600 dark:text-blue-400',
                    pulse: false,
                };
        }
    };

    const displayTickets = showAll ? enhancedTickets : enhancedTickets.slice(0, 8);

    if (enhancedTickets.length === 0) return null;

    return (
        <>
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <TicketIcon className="h-4 w-4" />
                        </div>
                        <h2 className="text-lg font-semibold text-foreground">
                            Recent Tickets
                        </h2>
                    </div>

                    {enhancedTickets.length > 5 ? (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowAll(!showAll)}
                            className="h-8 gap-1 text-xs font-medium text-muted-foreground hover:text-primary"
                        >
                            {showAll ? 'Show Less' : 'View All'}
                            <ChevronRight
                                className={cn(
                                    'h-3 w-3 transition-transform',
                                    showAll && 'rotate-90',
                                )}
                            />
                        </Button>
                    ) : null}
                </div>

                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    {displayTickets.map((ticket) => {
                        const statusConfig = getStatusConfig(ticket.status);
                        const isActive = ['waiting', 'called', 'serving'].includes(
                            String(ticket.status ?? ''),
                        );

                        const createdAt = new Date(ticket.createdAt);
                        const createdLabel = Number.isNaN(createdAt.getTime())
                            ? ''
                            : createdAt.toLocaleString([], {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                              });

                        return (
                            <button
                                key={ticket.id}
                                onClick={() => openTicket(ticket.id)}
                                type="button"
                                className="group relative flex flex-col gap-3 overflow-hidden rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/50 hover:shadow-md active:scale-[0.98]"
                            >
                                <div className="flex w-full items-start justify-between">
                                    <div className="flex items-center gap-2">
                                        <div
                                            className={cn(
                                                'flex h-8 w-8 items-center justify-center rounded-lg border',
                                                statusConfig.bgColor,
                                                statusConfig.borderColor,
                                            )}
                                        >
                                            <TicketIcon
                                                className={cn(
                                                    'h-4 w-4',
                                                    statusConfig.iconColor,
                                                )}
                                            />
                                        </div>
                                        <div>
                                            <div className="text-xs font-medium text-muted-foreground">
                                                Ticket #
                                            </div>
                                            <div className="text-sm font-bold text-foreground">
                                                {ticket.ticketNumber}
                                            </div>
                                        </div>
                                    </div>

                                    <span
                                        className={cn(
                                            'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border',
                                            statusConfig.bgColor,
                                            statusConfig.textColor,
                                            statusConfig.borderColor,
                                        )}
                                    >
                                        {statusConfig.pulse ? (
                                            <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                                        ) : null}
                                        {statusConfig.label}
                                    </span>
                                </div>

                                <div className="flex w-full items-center justify-between gap-4 border-t border-border pt-3">
                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <Building2 className="h-3.5 w-3.5" />
                                        <span className="truncate max-w-[140px]">
                                            {ticket.departmentName}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <Clock className="h-3.5 w-3.5" />
                                        <span>{createdLabel}</span>
                                    </div>
                                </div>

                                {isActive &&
                                (ticket.position !== undefined ||
                                    ticket.waiting !== undefined) ? (
                                    <div className="mt-1 flex w-full items-center gap-2 rounded-lg bg-muted p-2">
                                        {ticket.position !== undefined ? (
                                            <div className="flex-1 text-center">
                                                <div className="text-[10px] font-medium text-muted-foreground uppercase">
                                                    Position
                                                </div>
                                                <div className="text-sm font-bold text-foreground">
                                                    #{ticket.position}
                                                </div>
                                            </div>
                                        ) : null}
                                        {ticket.position !== undefined &&
                                        ticket.waiting !== undefined ? (
                                            <div className="h-6 w-px bg-border" />
                                        ) : null}
                                        {ticket.waiting !== undefined ? (
                                            <div className="flex-1 text-center">
                                                <div className="text-[10px] font-medium text-muted-foreground uppercase">
                                                    Ahead
                                                </div>
                                                <div className="text-sm font-bold text-foreground">
                                                    {ticket.waiting}
                                                </div>
                                            </div>
                                        ) : null}
                                    </div>
                                ) : null}
                            </button>
                        );
                    })}
                </div>

                {isRefreshing ? (
                    <div className="text-xs text-muted-foreground">
                        Refreshing...
                    </div>
                ) : null}
            </div>

            <StudentTicketDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                ticketId={selectedTicketId}
            />
        </>
    );
}
