import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatManilaDate } from '@/lib/time';
import { Head } from '@inertiajs/react';
import axios from 'axios';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    Calendar,
    ChevronLeft,
    ChevronRight,
    Clock,
    TrendingUp,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

type MonthlyPoint = {
    month: string;
    month_num: number;
    count: number;
    served: number;
    missed: number;
    successRate: number;
    avgWaitMinutes: number;
    peakHour: string;
};

export default function MonthlyAnalytics() {
    const [data, setData] = useState<MonthlyPoint[]>([]);
    const [loading, setLoading] = useState(true);
    const [totalQueues, setTotalQueues] = useState(0);
    const [avgMonthly, setAvgMonthly] = useState(0);
    const [maxMonthly, setMaxMonthly] = useState(0);
    const [currentYear, setCurrentYear] = useState<number>(
        new Date().getFullYear(),
    );
    const [chartType, setChartType] = useState<'area' | 'line' | 'bar'>('area');
    const [avgSuccessRate, setAvgSuccessRate] = useState(0);
    const [avgWaitMinutes, setAvgWaitMinutes] = useState(0);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchData().catch((e) =>
            setError(e?.message ?? 'Error loading analytics'),
        );
    }, [currentYear]);

    const fetchData = async () => {
        setLoading(true);
        setError(null);

        const res = await axios.get('/api/analytics/monthly', {
            params: { year: currentYear },
        });

        const incoming: MonthlyPoint[] = res.data?.data || [];
        setData(incoming);

        if (incoming.length > 0) {
            const total = incoming.reduce((sum, item) => sum + item.count, 0);
            const max = Math.max(...incoming.map((d) => d.count));
            const monthsWithData = incoming.filter((item) => item.count > 0).length;

            setTotalQueues(total);
            setMaxMonthly(max);
            setAvgMonthly(monthsWithData > 0 ? Math.round(total / monthsWithData) : 0);

            if (monthsWithData > 0) {
                const avgSuccess = Math.round(
                    incoming
                        .filter((m) => m.count > 0)
                        .reduce((s, m) => s + (m.successRate || 0), 0) /
                        monthsWithData,
                );

                const avgWait = Math.round(
                    incoming
                        .filter((m) => m.count > 0)
                        .reduce((s, m) => s + (m.avgWaitMinutes || 0), 0) /
                        monthsWithData,
                );

                setAvgSuccessRate(avgSuccess);
                setAvgWaitMinutes(avgWait);
            } else {
                setAvgSuccessRate(0);
                setAvgWaitMinutes(0);
            }
        } else {
            setTotalQueues(0);
            setAvgMonthly(0);
            setMaxMonthly(0);
            setAvgSuccessRate(0);
            setAvgWaitMinutes(0);
        }

        setLoading(false);
    };

    const CustomTick = (props: any) => {
        const { x, y, payload } = props;
        return (
            <g transform={`translate(${x},${y})`}>
                <text
                    x={0}
                    y={0}
                    dy={16}
                    textAnchor="end"
                    transform="rotate(-45)"
                    className="fill-muted-foreground text-[11px] font-medium sm:text-[12px]"
                >
                    {payload.value}
                </text>
            </g>
        );
    };

    const CustomYTick = (props: any) => {
        const { x, y, payload } = props;
        return (
            <g transform={`translate(${x},${y})`}>
                <text
                    x={0}
                    y={0}
                    dy={4}
                    textAnchor="end"
                    className="fill-muted-foreground text-[11px] sm:text-[12px]"
                >
                    {payload.value}
                </text>
            </g>
        );
    };

    const CustomTooltip = (props: any) => {
        const { active, payload, label } = props;
        if (active && payload && payload.length) {
            const point: MonthlyPoint = payload[0].payload;
            return (
                <div className="rounded-xl border border-border bg-popover p-4 shadow-xl backdrop-blur-sm">
                    <p className="mb-2 text-sm font-bold text-popover-foreground">
                        {label}
                    </p>
                    <p className="text-sm text-blue-500">
                        📊 Queues:{' '}
                        <span className="font-bold">{point.count}</span>
                    </p>
                    <p className="text-sm text-emerald-500">
                        ✅ Success:{' '}
                        <span className="font-bold">
                            {point.successRate}%
                        </span>
                    </p>
                    <p className="text-sm text-orange-500">
                        ⏱ Avg wait:{' '}
                        <span className="font-bold">
                            {point.avgWaitMinutes}m
                        </span>
                    </p>
                    <p className="text-sm text-violet-500">
                        ⚡ Peak:{' '}
                        <span className="font-bold">{point.peakHour}</span>
                    </p>
                </div>
            );
        }
        return null;
    };

    const StatCard = ({
        label,
        value,
        icon,
        colorClass,
    }: {
        label: string;
        value: number | string;
        icon: ReactNode;
        colorClass: string;
    }) => (
        <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-6 shadow-sm transition-all hover:shadow-md sm:p-8">
            <div
                className={`absolute -right-12 -top-12 h-32 w-32 rounded-full blur-3xl opacity-10 ${colorClass}`}
            />

            <div className="relative z-10 flex items-start justify-between">
                <div>
                    <p className="mb-2 text-xs font-medium text-muted-foreground sm:text-sm">
                        {label}
                    </p>
                    <p className="text-3xl font-bold text-foreground sm:text-4xl">
                        {typeof value === 'number'
                            ? value.toLocaleString()
                            : value}
                    </p>
                </div>
                <div
                    className={`rounded-xl bg-secondary p-3 ${colorClass
                        .replace('bg-', 'text-')
                        .replace('opacity-10', '')} bg-opacity-10`}
                >
                    {icon}
                </div>
            </div>
        </div>
    );

    if (loading) {
        return (
            <AuthenticatedLayout>
                <Head title="Monthly Queue Statistics" />
                <div className="flex min-h-[50vh] w-full items-center justify-center">
                    <div className="text-center">
                        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-muted border-t-primary" />
                        <p className="text-muted-foreground">
                            Loading analytics...
                        </p>
                    </div>
                </div>
            </AuthenticatedLayout>
        );
    }

    const borderColor = 'hsl(var(--border))';
    const primaryColor = 'hsl(var(--primary))';

    return (
        <AuthenticatedLayout>
            <Head title="Monthly Queue Statistics" />
            <div className="w-full space-y-6 sm:space-y-8">
                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
                        {error}
                    </div>
                )}

                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h1 className="mb-2 text-3xl font-bold text-foreground sm:text-4xl">
                            Monthly Queue Statistics
                        </h1>
                        <p className="text-sm text-muted-foreground sm:text-base">
                            January - December {currentYear} • Year Overview
                        </p>
                    </div>

                    <div className="flex items-center gap-2 self-start rounded-xl border border-border bg-card p-1 shadow-sm lg:self-auto">
                        <button
                            onClick={() => setCurrentYear((y) => y - 1)}
                            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                            title="Previous Year"
                            type="button"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </button>
                        <div className="min-w-[90px] rounded-lg border border-primary/20 bg-primary/10 px-4 py-2 text-center font-bold text-primary">
                            {currentYear}
                        </div>
                        <button
                            onClick={() => setCurrentYear((y) => y + 1)}
                            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                            title="Next Year"
                            type="button"
                        >
                            <ChevronRight className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-5">
                    <StatCard
                        label="Total Queues"
                        value={totalQueues}
                        icon={<Calendar className="h-6 w-6 text-blue-500" />}
                        colorClass="bg-blue-500"
                    />
                    <StatCard
                        label="Average per Month"
                        value={avgMonthly}
                        icon={
                            <TrendingUp className="h-6 w-6 text-green-500" />
                        }
                        colorClass="bg-green-500"
                    />
                    <StatCard
                        label="Peak Month Volume"
                        value={maxMonthly}
                        icon={
                            <TrendingUp className="h-6 w-6 text-purple-500" />
                        }
                        colorClass="bg-purple-500"
                    />
                    <StatCard
                        label="Avg Success Rate (%)"
                        value={avgSuccessRate}
                        icon={
                            <TrendingUp className="h-6 w-6 text-emerald-500" />
                        }
                        colorClass="bg-emerald-500"
                    />
                    <StatCard
                        label="Avg Wait (minutes)"
                        value={avgWaitMinutes}
                        icon={<Clock className="h-6 w-6 text-orange-500" />}
                        colorClass="bg-orange-500"
                    />
                </div>

                <div className="w-fit flex-wrap gap-2 rounded-xl border border-border bg-card p-2 shadow-sm flex">
                    {(['area', 'line', 'bar'] as const).map((type) => (
                        <button
                            key={type}
                            onClick={() => setChartType(type)}
                            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all capitalize ${
                                chartType === type
                                    ? 'bg-primary text-primary-foreground shadow-md'
                                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                            }`}
                            type="button"
                        >
                            {type} Chart
                        </button>
                    ))}
                </div>

                <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
                    <div className="mb-6">
                        <h2 className="mb-1 text-xl font-bold text-foreground sm:text-2xl">
                            Yearly Queue Trend
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Monthly progression and performance metrics
                        </p>
                    </div>

                    {data.length > 0 ? (
                        <div className="h-[45vh] min-h-[320px] max-h-[520px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                {chartType === 'area' ? (
                                    <AreaChart
                                        data={data}
                                        margin={{
                                            top: 10,
                                            right: 30,
                                            left: 0,
                                            bottom: 0,
                                        }}
                                    >
                                        <defs>
                                            <linearGradient
                                                id="colorCount"
                                                x1="0"
                                                y1="0"
                                                x2="0"
                                                y2="1"
                                            >
                                                <stop
                                                    offset="5%"
                                                    stopColor={primaryColor}
                                                    stopOpacity={0.8}
                                                />
                                                <stop
                                                    offset="95%"
                                                    stopColor={primaryColor}
                                                    stopOpacity={0}
                                                />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke={borderColor}
                                            opacity={0.5}
                                            vertical={false}
                                        />
                                        <XAxis
                                            dataKey="month"
                                            tick={<CustomTick />}
                                            height={60}
                                            stroke={borderColor}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            tick={<CustomYTick />}
                                            allowDecimals={false}
                                            stroke={borderColor}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip content={<CustomTooltip />} />
                                        <Area
                                            type="monotone"
                                            dataKey="count"
                                            stroke={primaryColor}
                                            strokeWidth={3}
                                            fillOpacity={1}
                                            fill="url(#colorCount)"
                                        />
                                    </AreaChart>
                                ) : chartType === 'line' ? (
                                    <LineChart
                                        data={data}
                                        margin={{
                                            top: 10,
                                            right: 30,
                                            left: 0,
                                            bottom: 0,
                                        }}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke={borderColor}
                                            opacity={0.5}
                                            vertical={false}
                                        />
                                        <XAxis
                                            dataKey="month"
                                            tick={<CustomTick />}
                                            height={60}
                                            stroke={borderColor}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            tick={<CustomYTick />}
                                            allowDecimals={false}
                                            stroke={borderColor}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip content={<CustomTooltip />} />
                                        <Line
                                            type="monotone"
                                            dataKey="count"
                                            stroke={primaryColor}
                                            strokeWidth={3}
                                            dot={{
                                                fill: primaryColor,
                                                r: 4,
                                                strokeWidth: 0,
                                            }}
                                            activeDot={{ r: 6 }}
                                        />
                                    </LineChart>
                                ) : (
                                    <BarChart
                                        data={data}
                                        margin={{
                                            top: 10,
                                            right: 30,
                                            left: 0,
                                            bottom: 0,
                                        }}
                                    >
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            stroke={borderColor}
                                            opacity={0.5}
                                            vertical={false}
                                        />
                                        <XAxis
                                            dataKey="month"
                                            tick={<CustomTick />}
                                            height={60}
                                            stroke={borderColor}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            tick={<CustomYTick />}
                                            allowDecimals={false}
                                            stroke={borderColor}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <Tooltip content={<CustomTooltip />} />
                                        <Bar
                                            dataKey="count"
                                            fill={primaryColor}
                                            radius={[4, 4, 0, 0]}
                                        />
                                    </BarChart>
                                )}
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="flex h-[300px] items-center justify-center sm:h-[400px]">
                            <p className="text-muted-foreground">
                                No data available for this year
                            </p>
                        </div>
                    )}

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
                        <p className="text-xs text-muted-foreground sm:text-sm">
                            Data updated on {formatManilaDate(new Date())}
                        </p>
                        <div className="flex gap-4">
                            <div className="text-xs sm:text-sm">
                                <p className="text-muted-foreground">
                                    Highest
                                </p>
                                <p className="text-lg font-bold text-blue-500">
                                    {maxMonthly}
                                </p>
                            </div>
                            <div className="text-xs sm:text-sm">
                                <p className="text-muted-foreground">
                                    Average
                                </p>
                                <p className="text-lg font-bold text-green-500">
                                    {avgMonthly}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
