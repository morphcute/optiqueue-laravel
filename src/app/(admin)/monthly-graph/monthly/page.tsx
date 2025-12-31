"use client";

import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import toast, { Toaster } from "react-hot-toast";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

export default function MonthlyListPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalQueues, setTotalQueues] = useState(0);
  const [avgMonthly, setAvgMonthly] = useState(0);

  const [currentYear, setCurrentYear] = useState<number>(
    new Date().getFullYear()
  );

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
      console.log("monthly graph data:", currentYear, result.data);

      const incoming = result.data || [];
      setData(incoming);

      if (incoming.length > 0) {
        const total = incoming.reduce(
          (sum: number, item: any) => sum + item.count,
          0
        );
        setTotalQueues(total);

        const monthsWithData = incoming.filter(
          (item: any) => item.count > 0
        ).length;
        setAvgMonthly(
          monthsWithData > 0 ? Math.round(total / monthsWithData) : 0
        );
      } else {
        setTotalQueues(0);
        setAvgMonthly(0);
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
          className="fill-foreground text-[11px] sm:text-[13px] font-medium"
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
          className="fill-foreground text-[11px] sm:text-[13px]"
        >
          {payload.value}
        </text>
      </g>
    );
  };

  const CustomTooltip = (props: any) => {
    const { active, payload, label } = props;
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-border rounded-lg p-2 shadow-lg">
          <p className="text-popover-foreground font-semibold text-sm">
            {label}
          </p>
          <p className="text-primary text-sm">
            Queues: {payload[0].value}
          </p>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <p className="text-muted-foreground text-sm">Loading...</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <Toaster position="top-center" />

      <div className="mx-auto w-full max-w-7xl px-3 sm:px-4 lg:px-6 space-y-4 sm:space-y-6 pb-6">
        {/* Header with Year Navigation */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              Monthly Queue Statistics
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              January - December {currentYear}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setCurrentYear((y) => y - 1)}
              className="p-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border"
              title="Previous Year"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <div className="flex items-center justify-center gap-1 px-3 sm:px-4 py-2 bg-primary/10 text-primary rounded-lg font-medium min-w-[90px] sm:min-w-[100px] text-xs sm:text-sm">
              <Calendar className="w-4 h-4" />
              {currentYear}
            </div>
            <button
              onClick={() => setCurrentYear((y) => y + 1)}
              className="p-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border"
              title="Next Year"
            >
              <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-card border border-border rounded-lg shadow-sm p-4 sm:p-6">
            <p className="text-xs sm:text-sm text-muted-foreground mb-1">
              Total Queues
            </p>
            <p className="text-2xl sm:text-3xl font-bold text-foreground">
              {totalQueues}
            </p>
          </div>
          <div className="bg-card border border-border rounded-lg shadow-sm p-4 sm:p-6">
            <p className="text-xs sm:text-sm text-muted-foreground mb-1">
              Average per Month
            </p>
            <p className="text-2xl sm:text-3xl font-bold text-foreground">
              {avgMonthly}
            </p>
          </div>
          <div className="bg-card border border-border rounded-lg shadow-sm p-4 sm:p-6">
            <p className="text-xs sm:text-sm text-muted-foreground mb-1">
              Months with Data
            </p>
            <p className="text-2xl sm:text-3xl font-bold text-foreground">
              {data.filter((item: any) => item.count > 0).length}/12
            </p>
          </div>
        </div>

        {/* Line Chart Card */}
        <div className="bg-card border border-border rounded-lg shadow-sm p-4 sm:p-6">
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-4 sm:mb-6">
            Yearly Queue Trend
          </h2>
          <div className="h-[260px] sm:h-[340px] md:h-[420px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 5, right: 20, left: 10, bottom: 60 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--muted-foreground))"
                  opacity={0.3}
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  tick={<CustomTick />}
                  height={70}
                  stroke="hsl(var(--muted-foreground))"
                />
                <YAxis
                  tick={<CustomYTick />}
                  allowDecimals={false}
                  stroke="hsl(var(--muted-foreground))"
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  wrapperStyle={{
                    paddingTop: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  className="stroke-primary"
                  strokeWidth={3}
                  name="Queue Count"
                  dot={{ className: "fill-primary", r: 5 }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}