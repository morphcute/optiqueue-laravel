"use client";

import { useState, useEffect } from "react";
import { 
  Timer, 
  FileText, 
  Send, 
  Activity, 
  User, 
  Clock, 
  AlertCircle 
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  Cell 
} from "recharts";

import { QueuePreview } from "@/components/call-window/QueuePreview";

type CallWindowWidgetsProps = {
  currentTicket: string | null;
  serviceName: string | null;
  startTime: number | null; // Timestamp when service started
  ticketsServedHistory: { time: string; count: number }[]; // For the graph
  nextInQueue: string[]; // 🚀 NEW: Upcoming tickets
};

export function CallWindowWidgets({
  currentTicket,
  serviceName,
  startTime,
  ticketsServedHistory,
  nextInQueue
}: CallWindowWidgetsProps) {
  const [remarks, setRemarks] = useState("");
  const [elapsedTime, setElapsedTime] = useState("00:00");

  // Timer Logic
  useEffect(() => {
    if (!startTime || !currentTicket) {
      setElapsedTime("00:00");
      return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const diff = Math.floor((now - startTime) / 1000);
      const mins = Math.floor(diff / 60).toString().padStart(2, "0");
      const secs = (diff % 60).toString().padStart(2, "0");
      setElapsedTime(`${mins}:${secs}`);
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime, currentTicket]);

  const handleRemarkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app, this would save to the backend
    console.log("Remark submitted:", remarks);
    setRemarks("");
    // Optional: Show toast
  };

  // Mock data if empty
  const graphData = ticketsServedHistory.length > 0 
    ? ticketsServedHistory 
    : [
        { time: "9am", count: 12 },
        { time: "10am", count: 19 },
        { time: "11am", count: 15 },
        { time: "12pm", count: 8 },
        { time: "1pm", count: 22 },
      ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      
      {/* 1. Current Ticket Details */}
      <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
            <User className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <h3 className="font-bold text-slate-700 dark:text-slate-300">Current Session</h3>
        </div>

        {currentTicket ? (
          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <div>
                <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Serving</p>
                <p className="text-3xl font-black text-slate-900 dark:text-white">{currentTicket}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Timer</p>
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <Timer className="w-4 h-4 animate-pulse" />
                  <p className="text-2xl font-mono font-bold">{elapsedTime}</p>
                </div>
              </div>
            </div>
            
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-500 mb-1">Service Type</p>
              <p className="font-medium text-slate-700 dark:text-slate-300 truncate">
                {serviceName || "General Inquiry"}
              </p>
            </div>
          </div>
        ) : (
          <div className="h-32 flex flex-col items-center justify-center text-slate-400">
            <Clock className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm font-medium">Waiting for call...</p>
          </div>
        )}
      </div>

      {/* 2. Performance Graph */}
      <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg p-6 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
              <Activity className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <h3 className="font-bold text-slate-700 dark:text-slate-300">Throughput</h3>
          </div>
          <div className="text-xs font-medium px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500">
            Last 5 Hrs
          </div>
        </div>

        <div className="flex-1 min-h-[140px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={graphData} barSize={20}>
              <XAxis 
                dataKey="time" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: '#94a3b8' }} 
                dy={10}
              />
              <Tooltip 
                cursor={{ fill: 'transparent' }}
                contentStyle={{ 
                  borderRadius: '12px', 
                  border: 'none', 
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                  backgroundColor: 'rgba(255, 255, 255, 0.9)'
                }}
              />
              <Bar dataKey="count" radius={[4, 4, 4, 4]} isAnimationActive={false}>
                {graphData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={index === graphData.length - 1 ? '#8b5cf6' : '#cbd5e1'} 
                    className="dark:fill-slate-700 dark:hover:fill-violet-500 hover:fill-violet-400 transition-all duration-300"
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      {/* 3. Queue Status */}
      <QueuePreview nextInQueue={nextInQueue} />
    </div>
  );
}
