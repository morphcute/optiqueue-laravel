"use client";

import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Coffee, Clock, Play, Square } from "lucide-react";

type BreakTimeButtonProps = {
  counterId: number;
  counterName: string;
  isOnBreak: boolean;
  breakEndTime: Date | null;
};

export default function BreakTimeButton({
  counterId,
  counterName,
  isOnBreak,
  breakEndTime,
}: BreakTimeButtonProps) {
  const [breakDuration, setBreakDuration] = useState<string>("10");
  const [breakReason, setBreakReason] = useState<string>("Break");
  const [loading, setLoading] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!isOnBreak || !breakEndTime) {
      setTimeRemaining("");
      setProgress(100);
      return;
    }

    const totalDuration = breakEndTime.getTime() - (breakEndTime.getTime() - (parseInt(breakDuration) * 60000));
    
    const interval = setInterval(() => {
      const now = Date.now();
      const diff = breakEndTime.getTime() - now;

      if (diff <= 0) {
        setTimeRemaining("");
        setProgress(0);
        return;
      }

      const m = Math.floor(diff / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeRemaining(`${m}:${s.toString().padStart(2, "0")}`);
      
      const elapsed = totalDuration - diff;
      setProgress(Math.max(0, 100 - (elapsed / totalDuration) * 100));
    }, 100);

    return () => clearInterval(interval);
  }, [isOnBreak, breakEndTime, breakDuration]);

  const handleStartBreak = async () => {
    if (loading) return;

    const durationNumber = Number(breakDuration);

    if (!durationNumber || Number.isNaN(durationNumber)) {
      toast.error("Invalid break duration");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`/api/counters/${counterId}/break/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          breakDuration: durationNumber,
          reason: breakReason || "Break",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("START BREAK ERROR:", data);
        toast.error(data.message || "Failed to start break");
        return;
      }

      toast.success(`${counterName} is now on break`, {
        icon: "☕",
        duration: 3000,
      });
    } catch (err) {
      console.error(err);
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  const handleEndBreak = async () => {
    if (loading) return;

    setLoading(true);

    try {
      const res = await fetch(`/api/counters/${counterId}/break/end`, {
        method: "POST",
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("END BREAK ERROR:", data);
        toast.error(data.message || "Failed to end break");
        return;
      }

      toast.success("Break ended - Welcome back!", {
        icon: "✅",
        duration: 3000,
      });
    } catch (err) {
      console.error(err);
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  };

  if (isOnBreak) {
    return (
      <div className="relative overflow-hidden rounded-2xl border-2 border-orange-200 bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100 shadow-xl">
        {/* Animated background pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,_rgba(251,146,60,0.15)_0%,_transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_50%,_rgba(245,158,11,0.15)_0%,_transparent_50%)]" />
        
        <div className="relative p-6 space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 animate-ping rounded-full bg-orange-400 opacity-75" />
                <div className="relative rounded-full bg-gradient-to-br from-orange-500 to-amber-600 p-3 shadow-lg">
                  <Coffee className="w-6 h-6 text-white" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-bold text-orange-900">On Break</h3>
                <p className="text-sm text-orange-700">{counterName}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-full bg-white/80 backdrop-blur-sm px-4 py-2 shadow-md">
              <Clock className="w-5 h-5 text-orange-600" />
              <span className="font-mono text-2xl font-black text-orange-900">
                {timeRemaining}
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-orange-800">
              <span>Time Remaining</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="relative h-3 overflow-hidden rounded-full bg-orange-200/50 shadow-inner">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 shadow-lg transition-all duration-300 ease-linear"
                style={{ width: `${progress}%` }}
              >
                <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-white/30 to-transparent" />
              </div>
            </div>
          </div>

          {/* End break button */}
          <button
            onClick={handleEndBreak}
            disabled={loading}
            className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-red-600 via-red-700 to-red-800 px-6 py-4 font-bold text-white shadow-lg transition-all duration-300 hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700" />
            <div className="relative flex items-center justify-center gap-2">
              <Square className="w-5 h-5" />
              <span className="text-lg">{loading ? "Ending..." : "End Break Now"}</span>
            </div>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-slate-200 bg-gradient-to-br from-white via-slate-50 to-blue-50 shadow-xl">
      {/* Animated background */}
      <div className="absolute inset-0 bg-[linear-gradient(45deg,_transparent_25%,_rgba(59,130,246,0.05)_25%,_rgba(59,130,246,0.05)_50%,_transparent_50%,_transparent_75%,_rgba(59,130,246,0.05)_75%)] bg-[length:20px_20px]" />
      
      <div className="relative p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 p-3 shadow-lg">
            <Coffee className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Take a Break</h3>
            <p className="text-sm text-slate-600">{counterName}</p>
          </div>
        </div>

        {/* Duration selector */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">
            Break Duration
          </label>
          <div className="grid grid-cols-5 gap-2">
            {[5, 10, 15, 30, 60].map((duration) => (
              <button
                key={duration}
                onClick={() => setBreakDuration(String(duration))}
                className={`relative overflow-hidden rounded-lg px-3 py-3 text-center font-bold transition-all duration-200 ${
                  breakDuration === String(duration)
                    ? "bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg scale-105"
                    : "bg-white text-slate-700 shadow hover:shadow-md hover:scale-105 border border-slate-200"
                }`}
              >
                <div className="text-lg">{duration}</div>
                <div className="text-[10px] uppercase tracking-wide opacity-90">
                  min
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Reason input */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">
            Reason (Optional)
          </label>
          <input
            type="text"
            value={breakReason}
            onChange={(e) => setBreakReason(e.target.value)}
            placeholder="e.g., Lunch, Restroom, Meeting..."
            className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/20 transition-all"
          />
        </div>

        {/* Start break button */}
        <button
          onClick={handleStartBreak}
          disabled={loading}
          className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 px-6 py-4 font-bold text-white shadow-lg transition-all duration-300 hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700" />
          <div className="relative flex items-center justify-center gap-2">
            <Play className="w-5 h-5" />
            <span className="text-lg">{loading ? "Starting..." : "Start Break"}</span>
          </div>
        </button>
      </div>
    </div>
  );
}