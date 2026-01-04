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
          dy={12}
          textAnchor="middle"
          className="fill-gray-600 dark:fill-gray-400 text-[11px] sm:text-[12px] font-medium"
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
          className="fill-gray-600 dark:fill-gray-400 text-[11px] sm:text-[12px]"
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
        <div className="bg-white dark:bg-gray-900/95 border border-blue-500/30 rounded-xl p-4 shadow-2xl backdrop-blur-sm">
          <p className="text-gray-900 dark:text-white font-bold text-sm mb-2">
            {point.day}
          </p>
          <p className="text-blue-600 dark:text-blue-400 text-sm">
            📊 Queues: <span className="font-bold">{point.count}</span>
          </p>
          <p className="text-emerald-600 dark:text-emerald-400 text-sm">
            ✅ Success:{" "}
            <span className="font-bold">{point.successRate}%</span>
          </p>
          <p className="text-orange-600 dark:text-orange-400 text-sm">
            ⏱ Avg wait:{" "}
            <span className="font-bold">{point.avgWaitMinutes}m</span>
          </p>
          <p className="text-violet-600 dark:text-violet-400 text-sm">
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
    gradient,
  }: {
    label: string;
    value: number | string;
    icon: React.ReactNode;
    gradient: string;
  }) => (
    <div
      className={`relative overflow-hidden rounded-xl p-6 sm:p-8 border border-gray-200 dark:border-gray-700 group transition-all hover:border-blue-500/50 bg-white dark:bg-transparent ${gradient}`}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="absolute -right-12 -top-12 w-32 h-32 bg-blue-500/5 dark:bg-white/5 rounded-full blur-3xl group-hover:bg-blue-500/10 dark:group-hover:bg-white/10 transition-colors" />

      <div className="relative z-10 flex items-start justify-between">
        <div>
          <p className="text-gray-600 dark:text-gray-400 text-xs sm:text-sm font-medium mb-2">
            {label}
          </p>
          <p className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
            {typeof value === "number" ? value.toLocaleString() : value}
          </p>
        </div>
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-white/10 group-hover:bg-blue-100 dark:group-hover:bg-white/20 transition-colors">
          {icon}
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="w-full min-h-screen bg-gray-50 dark:bg-gradient-to-br dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gray-300 dark:border-gray-700 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">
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
    <div className="w-full min-h-screen bg-gray-50 dark:bg-gradient-to-br dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      <Toaster position="top-center" />

      {/* Background blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 -right-1/4 w-96 h-96 bg-blue-500/10 dark:bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-1/4 -left-1/4 w-96 h-96 bg-purple-500/10 dark:bg-purple-500/10 rounded-full blur-3xl animate-pulse" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl xl:max-w-7xl 2xl:max-w-6xl px-4 lg:px-6 2xl:px-0 space-y-6 sm:space-y-8 py-8 sm:py-12">
        {/* Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-blue-500/20 dark:bg-blue-500/20 border border-blue-500/50 dark:border-blue-500/50">
                <TrendingUp className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-white">
                Daily Queue Statistics
              </h1>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">
              Week {weekNum} of {displayYear} • {weekRange}
            </p>
          </div>

          {/* Navigation */}
          <div className="flex items-center gap-2 bg-white dark:bg-gray-800/50 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-xl p-3 shadow-sm">
            <button
              onClick={handlePreviousWeek}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              title="Previous Week"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="relative">
              <input
                type="date"
                value={selectedDate.toISOString().split("T")[0]}
                onChange={handleDateChange}
                className="px-3 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Calendar className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-400 pointer-events-none" />
            </div>
            <button
              onClick={handleNextWeek}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              title="Next Week"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stat cards: 5 cards, one line on lg+ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6">
          <StatCard
            label="Total Queues"
            value={totalQueues}
            icon={
              <Calendar className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            }
            gradient="bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-900/30 dark:to-blue-900/10"
          />
          <StatCard
            label="Average per Day"
            value={avgDaily}
            icon={
              <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
            }
            gradient="bg-gradient-to-br from-green-50 to-green-100/50 dark:from-green-900/30 dark:to-green-900/10"
          />
          <StatCard
            label="Peak Day Volume"
            value={maxDaily}
            icon={
              <TrendingUp className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            }
            gradient="bg-gradient-to-br from-purple-50 to-purple-100/50 dark:from-purple-900/30 dark:to-purple-900/10"
          />
          <StatCard
            label="Week Success Rate (%)"
            value={avgWeekSuccessRate}
            icon={
              <TrendingUp className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            }
            gradient="bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-900/30 dark:to-emerald-900/10"
          />
          <StatCard
            label="Avg Wait (minutes)"
            value={avgWeekWaitMinutes}
            icon={
              <Clock className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            }
            gradient="bg-gradient-to-br from-orange-50 to-orange-100/50 dark:from-orange-900/30 dark:to-orange-900/10"
          />
        </div>

        {/* Chart controls */}
        <div className="flex flex-wrap gap-2 bg-white dark:bg-gray-800/50 backdrop-blur-sm p-3 rounded-xl border border-gray-200 dark:border-gray-700 w-fit shadow-sm">
          {(["area", "line", "bar"] as const).map((type) => (
            <button
              key={type}
              onClick={() => setChartType(type)}
              className={`px-4 py-2 rounded-lg font-medium text-sm transition-all capitalize ${
                chartType === type
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-500/50"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              {type} Chart
            </button>
          ))}
        </div>

        {/* Chart */}
        <div className="relative overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 backdrop-blur-sm p-6 sm:p-8 shadow-xl max-w-5xl mx-auto">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 dark:from-blue-500/5 to-purple-500/5 dark:to-purple-500/5 pointer-events-none" />

          <div className="relative z-10">
            <div className="mb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-1">
                Weekly Queue Trend
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Daily progression for the selected week
              </p>
            </div>

            {data.length > 0 ? (
              <div className="h-[45vh] min-h-[320px] max-h-[520px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === "area" ? (
                    <AreaChart
                      data={data}
                      margin={{ top: 10, right: 30, left: 0, bottom: 40 }}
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
                            stopColor="#3b82f6"
                            stopOpacity={0.8}
                          />
                          <stop
                            offset="95%"
                            stopColor="#3b82f6"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#d1d5db"
                        className="dark:stroke-gray-700"
                        opacity={0.3}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="day"
                        tick={<CustomTick />}
                        stroke="#9ca3af"
                        className="dark:stroke-gray-400"
                      />
                      <YAxis
                        tick={<CustomYTick />}
                        allowDecimals={false}
                        stroke="#9ca3af"
                        className="dark:stroke-gray-400"
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="count"
                        stroke="#3b82f6"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#colorCount)"
                      />
                    </AreaChart>
                  ) : chartType === "line" ? (
                    <LineChart
                      data={data}
                      margin={{ top: 10, right: 30, left: 0, bottom: 40 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#d1d5db"
                        className="dark:stroke-gray-700"
                        opacity={0.3}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="day"
                        tick={<CustomTick />}
                        stroke="#9ca3af"
                        className="dark:stroke-gray-400"
                      />
                      <YAxis
                        tick={<CustomYTick />}
                        allowDecimals={false}
                        stroke="#9ca3af"
                        className="dark:stroke-gray-400"
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Line
                        type="monotone"
                        dataKey="count"
                        stroke="#3b82f6"
                        strokeWidth={3}
                        dot={{ fill: "#3b82f6", r: 5 }}
                        activeDot={{ r: 8 }}
                      />
                    </LineChart>
                  ) : (
                    <BarChart
                      data={data}
                      margin={{ top: 10, right: 30, left: 0, bottom: 40 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#d1d5db"
                        className="dark:stroke-gray-700"
                        opacity={0.3}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="day"
                        tick={<CustomTick />}
                        stroke="#9ca3af"
                        className="dark:stroke-gray-400"
                      />
                      <YAxis
                        tick={<CustomYTick />}
                        allowDecimals={false}
                        stroke="#9ca3af"
                        className="dark:stroke-gray-400"
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar
                        dataKey="count"
                        fill="#3b82f6"
                        radius={[8, 8, 0, 0]}
                      />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex items-center justify-center h-[300px] sm:h-[400px]">
                <p className="text-gray-500 dark:text-gray-400">
                  No data available for this week
                </p>
              </div>
            )}

            {/* Footer */}
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between flex-wrap gap-4">
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                Data updated on {new Date().toLocaleDateString()}
              </p>
              <div className="flex gap-4">
                <div className="text-xs sm:text-sm">
                  <p className="text-gray-600 dark:text-gray-400">Highest</p>
                  <p className="text-lg font-bold text-blue-600 dark:text-blue-400">
                    {maxDaily}
                  </p>
                </div>
                <div className="text-xs sm:text-sm">
                  <p className="text-gray-600 dark:text-gray-400">Average</p>
                  <p className="text-lg font-bold text-green-600 dark:text-green-400">
                    {avgDaily}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>  
    </div>
  );
}
