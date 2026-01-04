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
    const { active, payload, label } = props;
    if (active && payload && payload.length) {
      const point: MonthlyPoint = payload[0].payload;
      return (
        <div className="bg-white dark:bg-gray-900/95 border border-blue-500/30 rounded-xl p-4 shadow-2xl backdrop-blur-sm">
          <p className="text-gray-900 dark:text-white font-bold text-sm mb-2">
            {label}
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
                Monthly Queue Statistics
              </h1>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base">
              January - December {currentYear} • Year Overview
            </p>
          </div>

          {/* Year nav */}
          <div className="flex items-center gap-2 bg-white dark:bg-gray-800/50 backdrop-blur-sm border border-gray-200 dark:border-gray-700 rounded-xl p-2 shadow-sm">
            <button
              onClick={() => setCurrentYear((y) => y - 1)}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              title="Previous Year"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg font-bold text-white min-w-[90px] text-center">
              {currentYear}
            </div>
            <button
              onClick={() => setCurrentYear((y) => y + 1)}
              className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              title="Next Year"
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
            label="Average per Month"
            value={avgMonthly}
            icon={
              <TrendingUp className="w-6 h-6 text-green-600 dark:text-green-400" />
            }
            gradient="bg-gradient-to-br from-green-50 to-green-100/50 dark:from-green-900/30 dark:to-green-900/10"
          />
          <StatCard
            label="Peak Month Volume"
            value={maxMonthly}
            icon={
              <TrendingUp className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            }
            gradient="bg-gradient-to-br from-purple-50 to-purple-100/50 dark:from-purple-900/30 dark:to-purple-900/10"
          />
          <StatCard
            label="Avg Success Rate (%)"
            value={avgSuccessRate}
            icon={
              <TrendingUp className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            }
            gradient="bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-900/30 dark:to-emerald-900/10"
          />
          <StatCard
            label="Avg Wait (minutes)"
            value={avgWaitMinutes}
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

        {/* Chart card */}
        <div className="relative overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 backdrop-blur-sm p-6 sm:p-8 shadow-xl max-w-5xl mx-auto">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 dark:from-blue-500/5 to-purple-500/5 dark:to-purple-500/5 pointer-events-none" />

          <div className="relative z-10">
            <div className="mb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-1">
                Yearly Queue Trend
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Monthly progression and performance metrics
              </p>
            </div>

            {data.length > 0 ? (
              <div className="h-[45vh] min-h-[320px] max-h-[520px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === "area" ? (
                    <AreaChart
                      data={data}
                      margin={{ top: 10, right: 30, left: 0, bottom: 60 }}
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
                        dataKey="month"
                        tick={<CustomTick />}
                        height={80}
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
                      margin={{ top: 10, right: 30, left: 0, bottom: 60 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#d1d5db"
                        className="dark:stroke-gray-700"
                        opacity={0.3}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="month"
                        tick={<CustomTick />}
                        height={80}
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
                      margin={{ top: 10, right: 30, left: 0, bottom: 60 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#d1d5db"
                        className="dark:stroke-gray-700"
                        opacity={0.3}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="month"
                        tick={<CustomTick />}
                        height={80}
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
                  No data available for this year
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
                    {maxMonthly}
                  </p>
                </div>
                <div className="text-xs sm:text-sm">
                  <p className="text-gray-600 dark:text-gray-400">Average</p>
                  <p className="text-lg font-bold text-green-600 dark:text-green-400">
                    {avgMonthly}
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
