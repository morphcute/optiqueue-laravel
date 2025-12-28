"use client";

import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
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
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalQueues, setTotalQueues] = useState(0);
  const [avgMonthly, setAvgMonthly] = useState(0);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchData();
  }, [currentYear]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics/monthly?year=${currentYear}`);
      if (res.ok) {
        const result = await res.json();
        setData(result.data);

        if (result.data && result.data.length > 0) {
          const total = result.data.reduce(
            (sum: number, item: any) => sum + item.count,
            0
          );
          setTotalQueues(total);
          
          const monthsWithData = result.data.filter((item: any) => item.count > 0).length;
          setAvgMonthly(monthsWithData > 0 ? Math.round(total / monthsWithData) : 0);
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

  // Custom tick component that respects theme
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

  return (
    <div className="space-y-6">
      <Toaster position="top-center" />

      {/* Header with Year Navigation */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Monthly Queue Statistics
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            January - December {currentYear}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentYear(currentYear - 1)}
            className="p-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border"
            title="Previous Year"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="px-4 py-2 bg-primary/10 text-primary rounded-lg font-medium min-w-[100px] text-center">
            <Calendar className="w-4 h-4 inline mr-2" />
            {currentYear}
          </div>
          <button
            onClick={() => setCurrentYear(currentYear + 1)}
            className="p-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors border border-border"
            title="Next Year"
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
          <p className="text-sm text-muted-foreground mb-1">
            Average per Month
          </p>
          <p className="text-3xl font-bold text-foreground">{avgMonthly}</p>
        </div>
        <div className="bg-card border border-border rounded-lg shadow-sm p-6">
          <p className="text-sm text-muted-foreground mb-1">
            Months with Data
          </p>
          <p className="text-3xl font-bold text-foreground">
            {data.filter((item: any) => item.count > 0).length}/12
          </p>
        </div>
      </div>

      {/* Chart Card */}
      <div className="bg-card border border-border rounded-lg shadow-sm p-6">
        <h2 className="text-xl font-semibold text-foreground mb-6">
          Yearly Queue Trend
        </h2>
        <ResponsiveContainer width="100%" height={450}>
          <BarChart 
            data={data}
            margin={{ top: 5, right: 30, left: 20, bottom: 80 }}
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
              height={90}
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
                fontWeight: 600,
                marginBottom: '4px'
              }}
              itemStyle={{
                color: 'hsl(var(--popover-foreground))'
              }}
              cursor={{ fill: 'hsl(var(--muted))', opacity: 0.3 }}
            />
            <Legend 
              wrapperStyle={{ 
                paddingTop: '20px'
              }}
              iconType="rect"
            />
            <Bar
              dataKey="count"
              className="fill-primary"
              name="Queue Count"
              radius={[8, 8, 0, 0]}
              maxBarSize={60}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
