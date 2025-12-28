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
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalQueues, setTotalQueues] = useState(0);
  const [avgDaily, setAvgDaily] = useState(0);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [weekRange, setWeekRange] = useState("");

  useEffect(() => {
    fetchData();
  }, [selectedDate]);

  function getWeekNumber(date: Date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  }

  function getWeekRange(date: Date) {
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(date);
    monday.setDate(diff);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    const formatDate = (d: Date) => {
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    };

    return `${formatDate(monday)} - ${formatDate(sunday)}`;
  }

  const fetchData = async () => {
    setLoading(true);
    const year = selectedDate.getFullYear();
    const week = getWeekNumber(selectedDate);
    const range = getWeekRange(new Date(selectedDate));
    setWeekRange(range);

    try {
      const res = await fetch(`/api/analytics/daily?year=${year}&week=${week}`);
      if (res.ok) {
        const result = await res.json();
        setData(result.data);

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

  // Custom tick components
  const CustomTick = (props: any) => {
    const { x, y, payload } = props;
    return (
      <g transform={`translate(${x},${y})`}>
        <text
          x={0}
          y={0}
          dy={16}
          textAnchor="middle"
          className="fill-foreground text-[13px] font-medium"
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
          className="fill-foreground text-[13px]"
        >
          {payload.value}
        </text>
      </g>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  const weekNum = getWeekNumber(selectedDate);

  return (
    <div className="space-y-6">
      <Toaster position="top-center" />

      {/* Header with Navigation */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Daily Queue Statistics
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Week {weekNum} of {selectedDate.getFullYear()} ({weekRange})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePreviousWeek}
            className="p-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border"
            title="Previous Week"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="relative">
            <input
              type="date"
              value={selectedDate.toISOString().split("T")[0]}
              onChange={handleDateChange}
              className="px-4 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-ring pr-10"
            />
            <Calendar className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>

          <button
            onClick={handleNextWeek}
            className="p-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border"
            title="Next Week"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-lg shadow-sm p-6">
          <p className="text-sm text-muted-foreground mb-1">Total Queues</p>
          <p className="text-3xl font-bold text-foreground">{totalQueues}</p>
        </div>
        <div className="bg-card border border-border rounded-lg shadow-sm p-6">
          <p className="text-sm text-muted-foreground mb-1">Average per Day</p>
          <p className="text-3xl font-bold text-foreground">{avgDaily}</p>
        </div>
        <div className="bg-card border border-border rounded-lg shadow-sm p-6">
          <p className="text-sm text-muted-foreground mb-1">Days with Data</p>
          <p className="text-3xl font-bold text-foreground">{data.length}</p>
        </div>
      </div>

      {/* Chart Card */}
      <div className="bg-card border border-border rounded-lg shadow-sm p-6">
        <h2 className="text-xl font-semibold text-foreground mb-4">
          Weekly Queue Trend
        </h2>
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height={400}>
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
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--popover))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  color: 'hsl(var(--popover-foreground))',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }}
                labelStyle={{ 
                  color: 'hsl(var(--popover-foreground))', 
                  fontWeight: 600 
                }}
                itemStyle={{
                  color: 'hsl(var(--popover-foreground))'
                }}
              />
              <Legend 
                wrapperStyle={{ 
                  paddingTop: '20px'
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
        ) : (
          <div className="flex items-center justify-center h-[400px]">
            <p className="text-muted-foreground">
              No data available for this week
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
