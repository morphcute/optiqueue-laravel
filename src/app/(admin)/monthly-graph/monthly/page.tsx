"use client";

import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import toast, { Toaster } from "react-hot-toast";
import { Calendar, ChevronLeft, ChevronRight, TrendingUp, Clock } from "lucide-react";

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

export default function MonthlyListPage() {
  const [data, setData] = useState<MonthlyPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalQueues, setTotalQueues] = useState(0);
  const [avgMonthly, setAvgMonthly] = useState(0);
  const [maxMonthly, setMaxMonthly] = useState(0);
  const [currentYear, setCurrentYear] = useState<number>(
    new Date().getFullYear(),
  );
  const [chartType, setChartType] = useState<"area" | "line" | "bar">("area");

  // all‑year averages
  const [avgSuccessRate, setAvgSuccessRate] = useState(0);
  const [avgWaitMinutes, setAvgWaitMinutes] = useState(0);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentYear]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics/monthly?year=${currentYear}`);
      if (!res.ok) {
        toast.error("Failed to load data");
        return;
      }

      const result = await res.json();
      const incoming: MonthlyPoint[] = result.data || [];
      setData(incoming);

      if (incoming.length > 0) {
        const total = incoming.reduce((sum, item) => sum + item.count, 0);
        const max = Math.max(...incoming.map((d) => d.count));
        const monthsWithData = incoming.filter((item) => item.count > 0).length;

        setTotalQueues(total);
        setMaxMonthly(max);
        setAvgMonthly(
          monthsWithData > 0 ? Math.round(total / monthsWithData) : 0,
        );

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
    } catch (err) {
      console.error(err);
      toast.error("Error loading analytics");
    } finally {
      setLoading(false);
    }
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
          className="fill-muted-foreground text-[11px] sm:text-[12px] font-medium"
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
        <div className="bg-popover border border-border rounded-xl p-4 shadow-xl backdrop-blur-sm">
          <p className="text-popover-foreground font-bold text-sm mb-2">
            {label}
          </p>
          <p className="text-blue-500 text-sm">
            📊 Queues: <span className="font-bold">{point.count}</span>
          </p>
          <p className="text-emerald-500 text-sm">
            ✅ Success:{" "}
            <span className="font-bold">{point.successRate}%</span>
          </p>
          <p className="text-orange-500 text-sm">
            ⏱ Avg wait:{" "}
            <span className="font-bold">{point.avgWaitMinutes}m</span>
          </p>
          <p className="text-violet-500 text-sm">
            ⚡ Peak: <span className="font-bold">{point.peakHour}</span>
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
    icon: React.ReactNode;
    colorClass: string;
  }) => (
    <div
      className={`relative overflow-hidden rounded-xl p-6 sm:p-8 border border-border bg-card shadow-sm hover:shadow-md transition-all group`}
    >
      <div className={`absolute -right-12 -top-12 w-32 h-32 rounded-full blur-3xl opacity-10 ${colorClass}`} />

      <div className="relative z-10 flex items-start justify-between">
        <div>
          <p className="text-muted-foreground text-xs sm:text-sm font-medium mb-2">
            {label}
          </p>
          <p className="text-3xl sm:text-4xl font-bold text-foreground">
            {typeof value === "number" ? value.toLocaleString() : value}
          </p>
        </div>
        <div className={`p-3 rounded-xl bg-secondary ${colorClass.replace('bg-', 'text-').replace('opacity-10', '')} bg-opacity-10`}>
          {icon}
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="w-full min-h-[50vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-muted border-t-primary rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">
            Loading analytics...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      <Toaster position="top-center" />

      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
            Monthly Queue Statistics
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            January - December {currentYear} • Year Overview
          </p>
        </div>

        {/* Year nav */}
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl p-1 shadow-sm self-start lg:self-auto">
          <button
            onClick={() => setCurrentYear((y) => y - 1)}
            className="p-2 hover:bg-accent hover:text-accent-foreground rounded-lg transition-colors text-muted-foreground"
            title="Previous Year"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="px-4 py-2 bg-primary/10 text-primary rounded-lg font-bold min-w-[90px] text-center border border-primary/20">
            {currentYear}
          </div>
          <button
            onClick={() => setCurrentYear((y) => y + 1)}
            className="p-2 hover:bg-accent hover:text-accent-foreground rounded-lg transition-colors text-muted-foreground"
            title="Next Year"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6">
        <StatCard
          label="Total Queues"
          value={totalQueues}
          icon={<Calendar className="w-6 h-6 text-blue-500" />}
          colorClass="bg-blue-500"
        />
        <StatCard
          label="Average per Month"
          value={avgMonthly}
          icon={<TrendingUp className="w-6 h-6 text-green-500" />}
          colorClass="bg-green-500"
        />
        <StatCard
          label="Peak Month Volume"
          value={maxMonthly}
          icon={<TrendingUp className="w-6 h-6 text-purple-500" />}
          colorClass="bg-purple-500"
        />
        <StatCard
          label="Avg Success Rate (%)"
          value={avgSuccessRate}
          icon={<TrendingUp className="w-6 h-6 text-emerald-500" />}
          colorClass="bg-emerald-500"
        />
        <StatCard
          label="Avg Wait (minutes)"
          value={avgWaitMinutes}
          icon={<Clock className="w-6 h-6 text-orange-500" />}
          colorClass="bg-orange-500"
        />
      </div>

      {/* Chart controls */}
      <div className="flex flex-wrap gap-2 bg-card p-2 rounded-xl border border-border w-fit shadow-sm">
        {(["area", "line", "bar"] as const).map((type) => (
          <button
            key={type}
            onClick={() => setChartType(type)}
            className={`px-4 py-2 rounded-lg font-medium text-sm transition-all capitalize ${
              chartType === type
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            {type} Chart
          </button>
        ))}
      </div>

      {/* Chart card */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-1">
            Yearly Queue Trend
          </h2>
          <p className="text-sm text-muted-foreground">
            Monthly progression and performance metrics
          </p>
        </div>

        {data.length > 0 ? (
          <div className="h-[45vh] min-h-[320px] max-h-[520px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === "area" ? (
                <AreaChart
                  data={data}
                  margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="oklch(var(--primary))" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="oklch(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(var(--border))" opacity={0.5} vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={<CustomTick />}
                    height={60}
                    stroke="oklch(var(--border))"
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={<CustomYTick />}
                    allowDecimals={false}
                    stroke="oklch(var(--border))"
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="oklch(var(--primary))"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorCount)"
                  />
                </AreaChart>
              ) : chartType === "line" ? (
                <LineChart
                  data={data}
                  margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(var(--border))" opacity={0.5} vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={<CustomTick />}
                    height={60}
                    stroke="oklch(var(--border))"
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={<CustomYTick />}
                    allowDecimals={false}
                    stroke="oklch(var(--border))"
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="oklch(var(--primary))"
                    strokeWidth={3}
                    dot={{ fill: "oklch(var(--primary))", r: 4, strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              ) : (
                <BarChart
                  data={data}
                  margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(var(--border))" opacity={0.5} vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={<CustomTick />}
                    height={60}
                    stroke="oklch(var(--border))"
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={<CustomYTick />}
                    allowDecimals={false}
                    stroke="oklch(var(--border))"
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar
                    dataKey="count"
                    fill="oklch(var(--primary))"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex items-center justify-center h-[300px] sm:h-[400px]">
            <p className="text-muted-foreground">
              No data available for this year
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 pt-6 border-t border-border flex items-center justify-between flex-wrap gap-4">
          <p className="text-xs sm:text-sm text-muted-foreground">
            Data updated on {new Date().toLocaleDateString()}
          </p>
          <div className="flex gap-4">
            <div className="text-xs sm:text-sm">
              <p className="text-muted-foreground">Highest</p>
              <p className="text-lg font-bold text-blue-500">
                {maxMonthly}
              </p>
            </div>
            <div className="text-xs sm:text-sm">
              <p className="text-muted-foreground">Average</p>
              <p className="text-lg font-bold text-green-500">
                {avgMonthly}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
