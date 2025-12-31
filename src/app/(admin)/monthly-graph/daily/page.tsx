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

export default function DailyListPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalQueues, setTotalQueues] = useState(0);
  const [avgDaily, setAvgDaily] = useState(0);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [weekRange, setWeekRange] = useState("");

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
    
    // Create a proper date for the Manila date
    const year = manilaDate.getFullYear();
    const month = manilaDate.getMonth();
    const day = manilaDate.getDate();
    
    // Get day of week (0 = Sunday, 1 = Monday, etc.)
    const tempDate = new Date(year, month, day);
    const dayOfWeek = tempDate.getDay();
    
    // Calculate which Thursday of the week we're in
    const diff = tempDate.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1) + 3;
    const thursday = new Date(year, month, diff);
    
    // Get first day of year
    const yearStart = new Date(year, 0, 1);
    
    // Calculate week number
    const weekNum = Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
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
    
    // Handle week 53 - it belongs to next year as week 1
    if (week > 52) {
      week = 53;
    }
    
    const range = getWeekRange(selectedDate);
    setWeekRange(range);

    try {
      const res = await fetch(`/api/analytics/daily?year=${year}&week=${week}`);
      if (res.ok) {
        const result = await res.json();
        setData(result.data || []);

        if (result.data && result.data.length > 0) {
          const total = result.data.reduce(
            (sum: number, item: any) => sum + item.count,
            0
          );
          setTotalQueues(total);
          setAvgDaily(Math.round(total / result.data.length));
        } else {
          setTotalQueues(0);
          setAvgDaily(0);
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
    const { active, payload } = props;
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{
          backgroundColor: "#1a1a1a",
          border: "1px solid #333",
          borderRadius: "6px",
          padding: "8px 12px",
          boxShadow: "0 4px 6px rgba(0, 0, 0, 0.3)"
        }}>
          <p style={{ color: "#fff", fontSize: "13px", fontWeight: 600, margin: "0 0 4px 0" }}>
            {data.day}
          </p>
          <p style={{ color: "#60a5fa", fontSize: "12px", margin: 0 }}>
            Queues: {data.count}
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

  const manilaDate = getManilaDate(selectedDate);
  const weekNum = getWeekNumber(selectedDate);
  const displayYear = manilaDate.getFullYear();

  return (
    <div className="w-full">
      <Toaster position="top-center" />
      <div className="mx-auto w-full max-w-7xl px-3 sm:px-4 lg:px-6 space-y-4 sm:space-y-6 pb-6">
        {/* Header with Navigation */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              Daily Queue Statistics
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Week {weekNum} of {displayYear} ({weekRange})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handlePreviousWeek}
              className="p-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border"
              title="Previous Week"
            >
              <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            <div className="relative">
              <input
                type="date"
                value={selectedDate.toISOString().split("T")[0]}
                onChange={handleDateChange}
                className="px-3 sm:px-4 py-2 bg-background border border-border rounded-lg text-foreground text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-ring pr-9 sm:pr-10"
              />
              <Calendar className="w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            </div>

            <button
              onClick={handleNextWeek}
              className="p-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border"
              title="Next Week"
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
              Average per Day
            </p>
            <p className="text-2xl sm:text-3xl font-bold text-foreground">
              {avgDaily}
            </p>
          </div>
          <div className="bg-card border border-border rounded-lg shadow-sm p-4 sm:p-6">
            <p className="text-xs sm:text-sm text-muted-foreground mb-1">
              Days with Data
            </p>
            <p className="text-2xl sm:text-3xl font-bold text-foreground">
              {data.length}
            </p>
          </div>
        </div>

        {/* Chart Card */}
        <div className="bg-card border border-border rounded-lg shadow-sm p-4 sm:p-6">
          <h2 className="text-lg sm:text-xl font-semibold text-foreground mb-3 sm:mb-4">
            Weekly Queue Trend
          </h2>
          {data.length > 0 ? (
            <div className="h-[260px] sm:h-[320px] md:h-[380px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--muted-foreground))"
                    opacity={0.3}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    tick={<CustomTick />}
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
                    dot={{ className: "fill-primary", r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[260px] sm:h-[320px]">
              <p className="text-sm text-muted-foreground">
                No data available for this week
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}