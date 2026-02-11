import QueueTable, { type QueueRow } from '@/Components/Call/QueueTable';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import axios from 'axios';
import { useEffect, useState } from 'react';

type QueueStatusResponse =
    | {
          status: 'success';
          usersID: number;
          counterID: number;
          totalQueue: number;
          served: number;
          avgTimeMinutes: number;
          serviceGroups: Array<{
              serviceId: number;
              serviceName: string;
              totalCount: number;
              waitingCount: number;
              calledCount: number;
              totalPages: number;
              currentPage: number;
              queues: QueueRow[];
          }>;
          pagination: { currentPage: number; totalCount: number; itemsPerPage: number };
      }
    | { status: 'error'; message: string };

export default function CallQueue() {
    const [data, setData] = useState<QueueStatusResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const page: any = usePage();
    const user = page.props.auth?.user;

    const search = typeof window !== 'undefined' ? window.location.search : '';
    const params = typeof window !== 'undefined' ? new URLSearchParams(search) : null;

    const requestedPage = Number(params?.get('page') ?? '') || 1;
    const userid =
        Number(params?.get('userid') ?? '') || Number(user?.id ?? 0) || undefined;
    const counterid =
        Number(params?.get('counterid') ?? '') ||
        Number(user?.assigned_counter_id ?? 0) ||
        undefined;

    const buildUrl = (nextPage: number) => {
        const next = new URLSearchParams();
        next.set('page', String(nextPage));
        if (userid) next.set('userid', String(userid));
        if (counterid) next.set('counterid', String(counterid));
        return `/call/queue?${next.toString()}`;
    };

    const load = async () => {
        setError(null);
        if (!counterid) {
            setData(null);
            return;
        }
        setLoading(true);
        try {
            const res = await axios.get<QueueStatusResponse>(
                '/api/queue/queue-status',
                { params: { counterid, usersID: userid, page: requestedPage } },
            );
            setData(res.data);
        } catch (e: any) {
            setError(e?.message ?? 'Failed to load');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, [requestedPage, counterid, userid]);

    return (
        <AuthenticatedLayout
            header="Today’s Queue"
        >
            <Head title="Today’s Queue" />
            <div className="w-full">
                <div className="mx-auto w-full max-w-7xl space-y-4 px-2 sm:space-y-6 sm:px-4 lg:px-6">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="text-lg font-semibold sm:text-2xl">
                                Today&apos;s Queue
                            </h1>
                            <p className="text-xs text-muted-foreground sm:text-sm">
                                Waiting tickets are shown first, then called tickets in time order.
                            </p>
                        </div>
                        <div className="flex flex-col gap-0.5 text-xs text-muted-foreground sm:items-end sm:text-[13px]">
                            <span>
                                Last updated:{' '}
                                {new Date().toLocaleString('en-PH', {
                                    timeZone: 'Asia/Manila',
                                })}
                            </span>
                            <span>
                                {data && data.status === 'success'
                                    ? `${data.pagination.totalCount} entries today`
                                    : '—'}
                            </span>
                            {counterid && <span>Counter #{counterid}</span>}
                        </div>
                    </div>

                    {!counterid && (
                        <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
                            No counter is assigned to this user. Assign a counter to your staff account, or open this page with <span className="font-medium">?counterid=</span>.
                        </div>
                    )}

                    {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <div className="flex items-center justify-end">
                        <button
                            className="rounded-md border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-accent disabled:opacity-60"
                            onClick={load}
                            disabled={!counterid || loading}
                        >
                            {loading ? 'Refreshing…' : 'Refresh'}
                        </button>
                    </div>

                    {data && data.status === 'success' && (
                        <>
                            {data.serviceGroups.length > 0 ? (
                                <div className="space-y-6">
                                    {data.serviceGroups.map((group) => (
                                        <div
                                            key={group.serviceId}
                                            className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
                                        >
                                            <div className="border-b border-border bg-muted/40 px-4 py-3 sm:px-6">
                                                <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                                                    <div>
                                                        <h2 className="text-sm font-semibold sm:text-base">
                                                            {group.serviceName}
                                                        </h2>
                                                        <p className="text-xs text-muted-foreground">
                                                            Total: {group.totalCount} •{' '}
                                                            <span className="text-orange-600">
                                                                {group.waitingCount} waiting
                                                            </span>{' '}
                                                            •{' '}
                                                            <span className="text-green-600">
                                                                {group.calledCount} called
                                                            </span>
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="overflow-x-auto">
                                                <QueueTable queues={group.queues} />
                                            </div>

                                            {group.totalPages > 1 && (
                                                <div className="px-4 py-3 sm:px-6">
                                                    <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                                                        <div className="text-muted-foreground">
                                                            Page{' '}
                                                            <span className="font-medium">
                                                                {group.currentPage}
                                                            </span>{' '}
                                                            of{' '}
                                                            <span className="font-medium">
                                                                {group.totalPages}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-1">
                                                            {group.currentPage > 1 && (
                                                                <Link
                                                                    href={buildUrl(
                                                                        group.currentPage - 1,
                                                                    )}
                                                                    className="rounded-md border border-border bg-card px-2 py-1 text-xs font-medium hover:bg-accent"
                                                                >
                                                                    Prev
                                                                </Link>
                                                            )}
                                                            {group.currentPage < group.totalPages && (
                                                                <Link
                                                                    href={buildUrl(
                                                                        group.currentPage + 1,
                                                                    )}
                                                                    className="rounded-md border border-border bg-card px-2 py-1 text-xs font-medium hover:bg-accent"
                                                                >
                                                                    Next
                                                                </Link>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {group.queues.length === 0 && (
                                                <div className="py-6 text-center text-sm text-muted-foreground">
                                                    No tickets for this service
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="rounded-xl border border-border bg-card p-8 text-center">
                                    <p className="mb-1 text-base font-medium text-muted-foreground">
                                        No queues today
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        All caught up!
                                    </p>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
