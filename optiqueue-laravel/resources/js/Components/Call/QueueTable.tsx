import { formatManilaDateTime } from '@/lib/time';

export type QueueRow = {
    QueueID: number;
    TicketNumber: string | null;
    ServiceName: string | null;
    Status: string;
    CreatedDateTime: string | null;
    CalledDateTime?: string | null;
};

function getStatusStyles(status: string) {
    switch (status) {
        case 'Called':
            return 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/40';
        case 'Waiting':
            return 'bg-amber-500/10 text-amber-500 border border-amber-500/40';
        default:
            return 'bg-red-500/10 text-red-500 border border-red-500/40';
    }
}

export default function QueueTable({ queues }: { queues: QueueRow[] }) {
    if (!queues || queues.length === 0) {
        return (
            <div className="py-12 text-center text-muted-foreground">
                <p className="text-lg">No records found for today</p>
            </div>
        );
    }

    return (
        <div className="w-full overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-border bg-muted/60">
                        <th className="px-4 py-3 text-left font-semibold text-muted-foreground sm:px-6">
                            Queue ID
                        </th>
                        <th className="px-4 py-3 text-left font-semibold text-muted-foreground sm:px-6">
                            Ticket
                        </th>
                        <th className="px-4 py-3 text-left font-semibold text-muted-foreground sm:px-6">
                            Service
                        </th>
                        <th className="px-4 py-3 text-left font-semibold text-muted-foreground sm:px-6">
                            Status
                        </th>
                        <th className="px-4 py-3 text-left font-semibold text-muted-foreground sm:px-6">
                            Queued
                        </th>
                        <th className="px-4 py-3 text-left font-semibold text-muted-foreground sm:px-6">
                            Called
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {queues.map((q, idx) => {
                        const key = `${q.QueueID}-${q.Status}-${q.CreatedDateTime ?? ''}-${q.CalledDateTime ?? ''}-${idx}`;

                        return (
                            <tr
                                key={key}
                                className="border-b border-border/60 transition-colors hover:bg-accent/40"
                            >
                                <td className="px-4 py-3 font-semibold text-primary sm:px-6">
                                    {q.QueueID}
                                </td>

                                <td className="px-4 py-3 sm:px-6">
                                    {q.TicketNumber ? (
                                        <code className="rounded bg-muted px-2 py-1 font-mono text-xs text-foreground sm:text-sm">
                                            {q.TicketNumber}
                                        </code>
                                    ) : (
                                        <span className="text-muted-foreground">
                                            —
                                        </span>
                                    )}
                                </td>

                                <td className="px-4 py-3 sm:px-6">
                                    {q.ServiceName ? (
                                        <span className="inline-flex items-center rounded bg-primary/10 px-2 py-1 text-xs text-primary sm:text-sm">
                                            {q.ServiceName}
                                        </span>
                                    ) : (
                                        <span className="text-muted-foreground">
                                            —
                                        </span>
                                    )}
                                </td>

                                <td className="px-4 py-3 sm:px-6">
                                    <span
                                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium sm:text-sm ${getStatusStyles(
                                            q.Status,
                                        )}`}
                                    >
                                        {q.Status}
                                    </span>
                                </td>

                                <td className="px-4 py-3 text-xs text-foreground sm:px-6 sm:text-sm">
                                    {q.CreatedDateTime
                                        ? formatManilaDateTime(
                                              new Date(q.CreatedDateTime),
                                          )
                                        : '—'}
                                </td>

                                <td className="px-4 py-3 text-xs text-muted-foreground sm:px-6 sm:text-sm">
                                    {q.CalledDateTime
                                        ? formatManilaDateTime(
                                              new Date(q.CalledDateTime),
                                          )
                                        : '—'}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

