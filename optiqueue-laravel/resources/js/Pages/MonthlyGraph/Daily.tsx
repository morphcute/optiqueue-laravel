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
import { useEffect, useState, type ChangeEvent, type ReactNode } from 'react';

type DailyPoint = {
    day: string;
    date: string;
    count: number;
    served: number;
    missed: number;
    successRate: number;
    avgWaitMinutes: number;
    peakHour: string;
};

export default function DailyAnalytics() {
    const [data, setData] = useState<DailyPoint[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [totalQueues, setTotalQueues] = useState(0);
    const [avgDaily, setAvgDaily] = useState(0);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [weekRange, setWeekRange] = useState('');
    const [chartType, setChartType] = useState<'area' | 'line' | 'bar'>('area');
    const [maxDaily, setMaxDaily] = useState(0);
    const [avgWeekSuccessRate, setAvgWeekSuccessRate] = useState(0);
    const [avgWeekWaitMinutes, setAvgWeekWaitMinutes] = useState(0);

    useEffect(() => {
        fetchData().catch((e) =>
            setError(e?.message ?? 'Error loading analytics'),
        );
    }, [selectedDate]);

    function getManilaDate(date: Date): Date {
        const manilaStr = date.toLocaleString('en-US', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        });
        return new Date(manilaStr);
    }

    function getWeekNumber(date: Date) {
        const manilaDate = getManilaDate(date);

        const year = manilaDate.getFullYear();
        const month = manilaDate.getMonth();
        const day = manilaDate.getDate();

        const tempDate = new Date(year, month, day);
        const dayOfWeek = tempDate.getDay();

        const diff =
            tempDate.getDate() -
            dayOfWeek +
            (dayOfWeek === 0 ? -6 : 1) +
            3;
        const thursday = new Date(year, month, diff);

        const yearStart = new Date(year, 0, 1);

        const weekNum = Math.ceil(
            ((thursday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
        );
        return weekNum;
    }

    function getWeekRange(date: Date) {
        const manilaDate = getManilaDate(date);

        const day = manilaDate.getDay();
        const diff = manilaDate.getDate() - day + (day === 0 ? -6 : 1);
        const monday = new Date(manilaDate);
        monday.setDate(diff);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);

        const formatDate = (d: Date) =>
            formatManilaDate(d, { month: 'short', day: 'numeric' });

        return `${formatDate(monday)} - ${formatDate(sunday)}`;
    }

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        const manilaDate = getManilaDate(selectedDate);
        let year = manilaDate.getFullYear();
        let week = getWeekNumber(manilaDate);

        if (week > 52) {
            week = 53;
        }

        setWeekRange(getWeekRange(selectedDate));

        const res = await axios.get('/api/analytics/daily', {
            params: { year, week },
        });

        const chartData: DailyPoint[] = res.data?.data || [];
        setData(chartData);

        if (chartData.length > 0) {
            const total = chartData.reduce((sum, item) => sum + item.count, 0);
            const max = Math.max(...chartData.map((d) => d.count));
            setTotalQueues(total);
            setMaxDaily(max);
            setAvgDaily(Math.round(total / chartData.length));

            const daysWithQueues = chartData.filter((d) => d.count > 0).length;

            const avgSuccess =
                daysWithQueues > 0
                    ? Math.round(
                          chartData
                              .filter((d) => d.count > 0)
                              .reduce((s, d) => s + (d.successRate || 0), 0) /
                              daysWithQueues,
                      )
                    : 0;

            const avgWait =
                daysWithQueues > 0
                    ? Math.round(
                          chartData
                              .filter((d) => d.count > 0)
                              .reduce(
                                  (s, d) => s + (d.avgWaitMinutes || 0),
                                  0,
                              ) / daysWithQueues,
                      )
                    : 0;

            setAvgWeekSuccessRate(avgSuccess);
            setAvgWeekWaitMinutes(avgWait);
        } else {
            setTotalQueues(0);
            setAvgDaily(0);
            setMaxDaily(0);
            setAvgWeekSuccessRate(0);
            setAvgWeekWaitMinutes(0);
        }

        setLoading(false);
    };

    const handlePreviousWeek = () => {
        const newDate = new Date(selectedDate);
        newDate.setDate(newDate.getDate() - 7);
        setSelectedDate(newDate);
    };

    const handleNextWeek = () => {
        const newDate = new Date(selectedDate);
        newDate.setDate(newDate.getDate() + 7);
        setSelectedDate(newDate);
    };

    const handleDateChange = (e: ChangeEvent<HTMLInputElement>) => {
        const newDate = new Date(e.target.value);
        setSelectedDate(newDate);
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
        const { active, payload } = props;
        if (active && payload && payload.length) {
            const point: DailyPoint = payload[0].payload;
            return (
                <div className="rounded-xl border border-border bg-popover p-4 shadow-xl backdrop-blur-sm">
                    <p className="mb-2 text-sm font-bold text-popover-foreground">
                        {point.day}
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
                <Head title="Daily Queue Statistics" />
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

    const manilaDate = getManilaDate(selectedDate);
    const weekNum = getWeekNumber(selectedDate);
    const displayYear = manilaDate.getFullYear();
    const borderColor = 'hsl(var(--border))';
    const primaryColor = 'hsl(var(--primary))';

    return (
        <AuthenticatedLayout>
            <Head title="Daily Queue Statistics" />
            <div className="w-full space-y-6 sm:space-y-8">
                {error && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
                        {error}
                    </div>
                )}

                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <h1 className="mb-2 text-3xl font-bold text-foreground sm:text-4xl">
                            Daily Queue Statistics
                        </h1>
                        <p className="text-sm text-muted-foreground sm:text-base">
                            Week {weekNum} of {displayYear} • {weekRange}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 self-start rounded-xl border border-border bg-card p-1 shadow-sm lg:self-auto">
                        <button
                            onClick={handlePreviousWeek}
                            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                            title="Previous Week"
                            type="button"
                        >
                            <ChevronLeft className="h-5 w-5" />
                        </button>
                        <div className="relative px-2">
                            <input
                                type="date"
                                value={selectedDate
                                    .toISOString()
                                    .split('T')[0]}
                                onChange={handleDateChange}
                                className="rounded-lg border border-primary/20 bg-primary/10 px-3 py-2 text-sm font-bold text-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
                            />
                        </div>
                        <button
                            onClick={handleNextWeek}
                            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                            title="Next Week"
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
                        label="Average per Day"
                        value={avgDaily}
                        icon={
                            <TrendingUp className="h-6 w-6 text-green-500" />
                        }
                        colorClass="bg-green-500"
                    />
                    <StatCard
                        label="Peak Day Volume"
                        value={maxDaily}
                        icon={
                            <TrendingUp className="h-6 w-6 text-purple-500" />
                        }
                        colorClass="bg-purple-500"
                    />
                    <StatCard
                        label="Week Success Rate (%)"
                        value={avgWeekSuccessRate}
                        icon={
                            <TrendingUp className="h-6 w-6 text-emerald-500" />
                        }
                        colorClass="bg-emerald-500"
                    />
                    <StatCard
                        label="Avg Wait (minutes)"
                        value={avgWeekWaitMinutes}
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
                            Weekly Queue Trend
                        </h2>
                        <p className="text-sm text-muted-foreground">
                            Daily progression for the selected week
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
                                            dataKey="day"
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
                                            dataKey="day"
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
                                            dataKey="day"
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
                                No data available for this week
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
                                    {maxDaily}
                                </p>
                            </div>
                            <div className="text-xs sm:text-sm">
                                <p className="text-muted-foreground">
                                    Average
                                </p>
                                <p className="text-lg font-bold text-green-500">
                                    {avgDaily}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
