import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import type { PageProps } from '@/types';
import {
    Activity,
    ArrowDownRight,
    ArrowUpRight,
    BarChart3,
    Building2,
    Calendar,
    CheckCircle2,
    Clock,
    ListChecks,
    TrendingUp,
    Users,
    XCircle,
    Zap,
} from 'lucide-react';
import { useMemo } from 'react';

export default function Dashboard() {
    const page = usePage<PageProps<Record<string, unknown>>>();
    const user = (page.props as any).auth?.user ?? null;
    const role = user?.role ?? 'User';
    const stats = (page.props as any).stats ?? null;
    const userDept = (page.props as any).userDept ?? null;

    const now = new Date();

    const formatManila = (date: Date, options: Intl.DateTimeFormatOptions) =>
        new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Manila',
            ...options,
        }).format(date);

    const todayStr = useMemo(
        () => formatManila(now, { year: 'numeric', month: 'long', day: 'numeric' }),
        [],
    );
    const shortDate = useMemo(
        () => formatManila(now, { month: 'short', day: 'numeric', year: 'numeric' }),
        [],
    );
    const currentTime = useMemo(
        () =>
            formatManila(now, {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
            }),
        [],
    );

    const totalToday = stats
        ? (stats.todayQueued ?? 0) + (stats.todayMissed ?? 0) + (stats.todayServed ?? 0)
        : 0;

    const completionRate = totalToday > 0 ? Math.round(((stats?.todayServed ?? 0) / totalToday) * 100) : 0;
    const missedRate = totalToday > 0 ? Math.round(((stats?.todayMissed ?? 0) / totalToday) * 100) : 0;

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-foreground">
                    Dashboard
                </h2>
            }
        >
            <Head title="Dashboard" />

            <div className="w-full motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
                <div className="w-full space-y-6">
                    <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
                        <div className="relative z-10">
                            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                <div>
                                    <h1 className="mb-1 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                                        Welcome back, {user?.name ?? user?.username ?? 'User'}!
                                    </h1>
                                    <p className="text-xs text-muted-foreground sm:text-sm">
                                        Here&apos;s what&apos;s happening with your queue today
                                    </p>

                                    {userDept?.departmentName && (
                                        <div className="mt-3 flex w-fit items-center gap-2 rounded-xl border border-primary bg-primary px-3 py-1.5">
                                            <Building2 className="h-3.5 w-3.5 text-primary-foreground" />
                                            <span className="text-xs font-medium text-primary-foreground">
                                                {userDept.departmentName}
                                            </span>
                                        </div>
                                    )}


                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary px-3 py-1.5">
                                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                                        <span className="text-[11px] font-semibold text-foreground sm:text-xs">
                                            {shortDate}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 rounded-xl border border-border bg-secondary px-3 py-1.5">
                                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                        <span className="tabular-nums text-[11px] font-semibold text-foreground sm:text-xs">
                                            {currentTime}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                        <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:shadow-md motion-safe:hover:-translate-y-0.5">
                            <div className="relative z-10">
                                <div className="mb-2 flex items-start justify-between">
                                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2 dark:border-emerald-800 dark:bg-emerald-950">
                                        <Users className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                    </div>
                                    <div className="flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 sm:text-xs">
                                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                        <span>LIVE</span>
                                    </div>
                                </div>

                                <p className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground sm:text-xs">
                                    Active Queue
                                </p>
                                <p className="mb-0.5 tabular-nums text-2xl font-bold text-foreground sm:text-3xl">
                                    {stats?.activeQueue ?? 0}
                                </p>
                                <p className="text-[10px] text-muted-foreground sm:text-xs">
                                    Waiting now
                                </p>
                            </div>
                        </div>

                        <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:shadow-md motion-safe:hover:-translate-y-0.5">
                            <div className="relative z-10">
                                <div className="mb-2 flex items-start justify-between">
                                    <div className="rounded-xl border border-sky-200 bg-sky-50 p-2 dark:border-sky-800 dark:bg-sky-950">
                                        <TrendingUp className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                                    </div>
                                    <div
                                        className={
                                            'flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium sm:text-xs ' +
                                            (completionRate >= 70
                                                ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                                : 'border border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-950 dark:text-orange-300')
                                        }
                                    >
                                        {completionRate >= 70 ? (
                                            <ArrowUpRight className="h-3 w-3" />
                                        ) : (
                                            <ArrowDownRight className="h-3 w-3" />
                                        )}
                                        <span className="tabular-nums">{completionRate}%</span>
                                    </div>
                                </div>

                                <p className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground sm:text-xs">
                                    Success Rate
                                </p>
                                <p className="mb-0.5 tabular-nums text-2xl font-bold text-foreground sm:text-3xl">
                                    {completionRate}%
                                </p>
                                <p className="text-[10px] text-muted-foreground sm:text-xs">
                                    Completion today
                                </p>
                            </div>
                        </div>

                        <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:shadow-md motion-safe:hover:-translate-y-0.5">
                            <div className="relative z-10">
                                <div className="mb-2 flex items-start justify-between">
                                    <div className="rounded-xl border border-orange-200 bg-orange-50 p-2 dark:border-orange-800 dark:bg-orange-950">
                                        <Clock className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                                    </div>
                                    <span className="rounded-full border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-700 dark:border-orange-800 dark:bg-orange-950 dark:text-orange-300 sm:text-xs">
                                        EST.
                                    </span>
                                </div>

                                <p className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground sm:text-xs">
                                    Avg Wait Time
                                </p>
                                <p className="mb-0.5 tabular-nums text-2xl font-bold text-foreground sm:text-3xl">
                                    ~{stats?.avgWaitTime ?? 0}m
                                </p>
                                <p className="text-[10px] text-muted-foreground sm:text-xs">
                                    Current estimate
                                </p>
                            </div>
                        </div>

                        <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:shadow-md motion-safe:hover:-translate-y-0.5">
                            <div className="relative z-10">
                                <div className="mb-2 flex items-start justify-between">
                                    <div className="rounded-xl border border-violet-200 bg-violet-50 p-2 dark:border-violet-800 dark:bg-violet-950">
                                        <Zap className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                                    </div>
                                    <span className="rounded-full border border-violet-200 bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-300 sm:text-xs">
                                        PEAK
                                    </span>
                                </div>

                                <p className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground sm:text-xs">
                                    Peak Hour
                                </p>
                                <p className="mb-0.5 text-lg font-bold text-foreground sm:text-xl">
                                    {stats?.peakHour ?? 'N/A'}
                                </p>
                                <p className="text-[10px] text-muted-foreground sm:text-xs">
                                    Busiest today
                                </p>
                            </div>
                        </div>

                        <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:shadow-md motion-safe:hover:-translate-y-0.5">
                            <div className="relative z-10">
                                <div className="mb-2 flex items-start justify-between">
                                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-2 dark:border-rose-800 dark:bg-rose-950">
                                        <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                                    </div>
                                    <span className="tabular-nums rounded-full border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300 sm:text-xs">
                                        {missedRate}%
                                    </span>
                                </div>

                                <p className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground sm:text-xs">
                                    Missed Today
                                </p>
                                <p className="mb-0.5 tabular-nums text-2xl font-bold text-foreground sm:text-3xl">
                                    {stats?.todayMissed ?? 0}
                                </p>
                                <p className="text-[10px] text-muted-foreground sm:text-xs">
                                    No shows
                                </p>
                            </div>
                        </div>
                    </div>

                    <div>
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-base font-semibold text-foreground sm:text-lg">
                                Today&apos;s Performance
                            </h2>
                            <span className="text-xs text-muted-foreground">
                                {todayStr}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
                            <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all duration-200 hover:shadow-md">
                                <div className="relative z-10">
                                    <div className="mb-3 flex items-start justify-between">
                                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 dark:border-emerald-800 dark:bg-emerald-950">
                                            <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                        </div>
                                    </div>
                                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:text-sm">
                                        Today Served
                                    </p>
                                    <p className="mb-2 tabular-nums text-3xl font-bold text-foreground sm:text-4xl">
                                        {stats?.todayServed ?? 0}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Successfully completed
                                    </p>
                                </div>
                            </div>

                            <div className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all duration-200 hover:shadow-md">
                                <div className="relative z-10">
                                    <div className="mb-3 flex items-start justify-between">
                                        <div className="rounded-xl border border-sky-200 bg-sky-50 p-2.5 dark:border-sky-800 dark:bg-sky-950">
                                            <BarChart3 className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                                        </div>
                                    </div>
                                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:text-sm">
                                        Total Served
                                    </p>
                                    <p className="mb-2 tabular-nums text-3xl font-bold text-foreground sm:text-4xl">
                                        {stats?.totalServed ?? 0}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        All-time completions
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div>
                        <h2 className="mb-3 text-base font-semibold text-foreground sm:text-lg">
                            Quick Actions
                        </h2>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                            <Link
                                href="/call/queue"
                                className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:shadow-md"
                            >
                                <div className="relative z-10">
                                    <div className="mb-3 w-fit rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 dark:border-emerald-800 dark:bg-emerald-950">
                                        <ListChecks className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                                    </div>
                                    <h3 className="mb-1 text-base font-semibold text-foreground">
                                        View Queue
                                    </h3>
                                    <p className="mb-2 text-xs text-muted-foreground">
                                        Manage active queue entries
                                    </p>
                                    <div className="flex items-center text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                        Go to queue
                                        <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                                    </div>
                                </div>
                            </Link>

                            <Link
                                href="/monthly-graph/daily"
                                className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:shadow-md"
                            >
                                <div className="relative z-10">
                                    <div className="mb-3 w-fit rounded-xl border border-sky-200 bg-sky-50 p-2.5 dark:border-sky-800 dark:bg-sky-950">
                                        <TrendingUp className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                                    </div>
                                    <h3 className="mb-1 text-base font-semibold text-foreground">
                                        Daily Analytics
                                    </h3>
                                    <p className="mb-2 text-xs text-muted-foreground">
                                        View weekly performance trends
                                    </p>
                                    <div className="flex items-center text-xs font-semibold text-sky-600 dark:text-sky-400">
                                        View analytics
                                        <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                                    </div>
                                </div>
                            </Link>

                            <Link
                                href="/monthly-graph/monthly"
                                className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 transition-all duration-200 hover:shadow-md"
                            >
                                <div className="relative z-10">
                                    <div className="mb-3 w-fit rounded-xl border border-rose-200 bg-rose-50 p-2.5 dark:border-rose-800 dark:bg-rose-950">
                                        <Activity className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                                    </div>
                                    <h3 className="mb-1 text-base font-semibold text-foreground">
                                        Monthly Analytics
                                    </h3>
                                    <p className="mb-2 text-xs text-muted-foreground">
                                        Explore yearly insights
                                    </p>
                                    <div className="flex items-center text-xs font-semibold text-rose-600 dark:text-rose-400">
                                        View reports
                                        <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                                    </div>
                                </div>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
