// components/call-window/Header.tsx
import { Clock, Award, Sparkles } from "lucide-react";
import { StatsCards } from "./StatsCards";

type HeaderProps = {
  counterName: string;
  sessionTime: number;
  ticketsPerMinute: number;
  totalQueue: number;
  served: number;
  avgTime: number; // Numeric seconds
};

export function Header({
  counterName,
  sessionTime,
  ticketsPerMinute,
  totalQueue,
  served,
  avgTime,
}: HeaderProps) {
  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="bg-gradient-to-r from-white via-slate-100 to-transparent border border-slate-200 dark:from-slate-800/90 dark:via-slate-800/50 dark:to-transparent dark:border-slate-700/50 backdrop-blur-xl rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-2xl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <div className="relative">
              <div className="h-3 w-3 bg-emerald-500 rounded-full animate-pulse shadow-lg shadow-emerald-500/50" />
              <div className="absolute inset-0 h-3 w-3 bg-emerald-500 rounded-full animate-ping" />
            </div>
            <span className="text-xs font-semibold text-emerald-500 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-2">
              Live Session
              <Sparkles className="w-4 h-4 animate-pulse" />
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">
            {counterName}
          </h1>
          <div className="flex items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span className="font-mono font-semibold text-slate-900 dark:text-white">
                {formatTime(sessionTime)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-yellow-500" />
              <span className="font-semibold">{ticketsPerMinute} tickets/min</span>
            </div>
          </div>
        </div>

        <StatsCards totalQueue={totalQueue} served={served} avgTime={avgTime} />
      </div>
    </div>
  );
}