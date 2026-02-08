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

type DailyPoint = {
  day: string;
  date: string;
  count: number;
  served: number;
  missed: number;
  successRate: number;      // %
  avgWaitMinutes: number;   // minutes
  peakHour: string;         // "10 AM-12 PM"
};

export default function DailyListPage() {
  const [data, setData] = useState<DailyPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalQueues, setTotalQueues] = useState(0);
  const [avgDaily, setAvgDaily] = useState(0);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [weekRange, setWeekRange] = useState("");
  const [chartType, setChartType] = useState<"area" | "line" | "bar">("area");
  const [maxDaily, setMaxDaily] = useState(0);

  // week‑level metrics
  const [avgWeekSuccessRate, setAvgWeekSuccessRate] = useState(0);
  const [avgWeekWaitMinutes, setAvgWeekWaitMinutes] = useState(0);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  // Convert date to Manila timezone
  function getManilaDate(date: Date): Date {
    const manilaStr = date.toLocaleString("en-US", {
      timeZone: "Asia/Manila",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    return new Date(manilaStr);
  }

  // Get week number in Manila timezone (ISO 8601)
  function getWeekNumber(date: Date) {
    const manilaDate = getManilaDate(date);

    const year = manilaDate.getFullYear();
    const month = manilaDate.getMonth();
    const day = manilaDate.getDate();

    const tempDate = new Date(year, month, day);
    const dayOfWeek = tempDate.getDay();

    const diff =
      tempDate.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1) + 3;
    const thursday = new Date(year, month, diff);

    const yearStart = new Date(year, 0, 1);

    const weekNum = Math.ceil(
      ((thursday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
    );
    return weekNum;
  }

  // Get week range in Manila timezone
  function getWeekRange(date: Date) {
    const manilaDate = getManilaDate(date);

    const day = manilaDate.getDay();
    const diff = manilaDate.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(manilaDate);
    monday.setDate(diff);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const formatDate = (d: Date) =>
      d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

    return `${formatDate(monday)} - ${formatDate(sunday)}`;
  }

  const fetchData = async () => {
    setLoading(true);
    const manilaDate = getManilaDate(selectedDate);
    let year = manilaDate.getFullYear();
    let week = getWeekNumber(manilaDate);

    if (week > 52) {
      week = 53;
    }

    const range = getWeekRange(selectedDate);
    setWeekRange(range);

    try {
      const res = await fetch(`/api/analytics/daily?year=${year}&week=${week}`);
      if (res.ok) {
        const result = await res.json();
        const chartData: DailyPoint[] = result.data || [];
        setData(chartData);

        if (chartData && chartData.length > 0) {
          const total = chartData.reduce(
            (sum, item) => sum + item.count,
            0,
          );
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
                    .reduce(
                      (s, d) => s + (d.successRate || 0),
                      0,
                    ) / daysWithQueues,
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
      } else {
        toast.error("Failed to load data");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error loading analytics");
    } finally {
      setLoading(false);
    }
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

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
    const { active, payload } = props;
    if (active && payload && payload.length) {
      const point: DailyPoint = payload[0].payload;
      return (
        <div className="bg-popover border border-border rounded-xl p-4 shadow-xl backdrop-blur-sm">
          <p className="text-popover-foreground font-bold text-sm mb-2">
            {point.day}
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

  const manilaDate = getManilaDate(selectedDate);
  const weekNum = getWeekNumber(selectedDate);
  const displayYear = manilaDate.getFullYear();

  return (
    <div className="w-full space-y-6 sm:space-y-8">
      <Toaster position="top-center" />

      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
            Daily Queue Statistics
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            Week {weekNum} of {displayYear} • {weekRange}
          </p>
        </div>

        {/* Navigation */}
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl p-1 shadow-sm self-start lg:self-auto">
          <button
            onClick={handlePreviousWeek}
            className="p-2 hover:bg-accent hover:text-accent-foreground rounded-lg transition-colors text-muted-foreground"
            title="Previous Week"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="relative px-2">
            <input
              type="date"
              value={selectedDate.toISOString().split("T")[0]}
              onChange={handleDateChange}
              className="px-3 py-2 bg-primary/10 text-primary border border-primary/20 rounded-lg text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <button
            onClick={handleNextWeek}
            className="p-2 hover:bg-accent hover:text-accent-foreground rounded-lg transition-colors text-muted-foreground"
            title="Next Week"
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
          icon={
            <Calendar className="w-6 h-6 text-blue-500" />
          }
          colorClass="bg-blue-500"
        />
        <StatCard
          label="Average per Day"
          value={avgDaily}
          icon={
            <TrendingUp className="w-6 h-6 text-green-500" />
          }
          colorClass="bg-green-500"
        />
        <StatCard
          label="Peak Day Volume"
          value={maxDaily}
          icon={
            <TrendingUp className="w-6 h-6 text-purple-500" />
          }
          colorClass="bg-purple-500"
        />
        <StatCard
          label="Week Success Rate (%)"
          value={avgWeekSuccessRate}
          icon={
            <TrendingUp className="w-6 h-6 text-emerald-500" />
          }
          colorClass="bg-emerald-500"
        />
        <StatCard
          label="Avg Wait (minutes)"
          value={avgWeekWaitMinutes}
          icon={
            <Clock className="w-6 h-6 text-orange-500" />
          }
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

      {/* Chart */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm">
        <div className="mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-1">
            Weekly Queue Trend
          </h2>
          <p className="text-sm text-muted-foreground">
            Daily progression for the selected week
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
                    <linearGradient
                      id="colorCount"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="oklch(var(--primary))"
                        stopOpacity={0.8}
                      />
                      <stop
                        offset="95%"
                        stopColor="oklch(var(--primary))"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="oklch(var(--border))"
                    opacity={0.5}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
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
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="oklch(var(--border))"
                    opacity={0.5}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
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
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="oklch(var(--border))"
                    opacity={0.5}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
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
              No data available for this week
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
                {maxDaily}
              </p>
            </div>
            <div className="text-xs sm:text-sm">
              <p className="text-muted-foreground">Average</p>
              <p className="text-lg font-bold text-green-500">
                {avgDaily}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}