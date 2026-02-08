// components/call-window/StatsCards.tsx
import { ClipboardList, Users, Activity } from "lucide-react";

interface StatsCardsProps {
  totalQueue: number;
  served: number;
  avgTime: number; // Numeric seconds
}

export function StatsCards({ totalQueue, served, avgTime }: StatsCardsProps) {
  // Format numeric seconds to "M:SS" or similar
  const formatAvgTime = (seconds: number) => {
    if (!seconds || seconds <= 0) return "0m";
    
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    if (mins === 0) return `${secs}s`;
    return `${mins}m ${secs}s`;
  };

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-4">
      {/* Queue */}
      <div
        className="
          group bg-gradient-to-br 
          from-blue-100/70 to-blue-200/40 
          dark:from-blue-600/20 dark:to-blue-800/20
          backdrop-blur-sm 
          border border-blue-300 dark:border-blue-500/30 
          rounded-xl sm:rounded-2xl p-3 sm:p-5 
          min-w-[90px] sm:min-w-[140px] text-center 
          hover:scale-105 transition-all duration-300 
          hover:shadow-2xl hover:shadow-blue-500/20
        "
      >
        <div className="flex items-center justify-center gap-2 mb-2 sm:mb-3">
          <div
            className="
              p-1 sm:p-2 
              bg-blue-200/70 dark:bg-blue-500/20 
              rounded-lg group-hover:bg-blue-300/80 dark:group-hover:bg-blue-500/30 
              transition-colors
            "
          >
            <ClipboardList className="w-4 h-4 sm:w-5 sm:h-5 text-blue-700 dark:text-blue-400" />
          </div>
        </div>
        <p className="text-[10px] sm:text-xs font-bold text-blue-700 dark:text-blue-300 uppercase tracking-widest mb-1 sm:mb-2">
          Queue
        </p>
        <div className="relative">
          <p className="text-3xl sm:text-4xl lg:text-5xl font-black text-blue-700 dark:text-blue-400 tabular-nums">
            {totalQueue}
          </p>
          <div className="absolute inset-0 bg-blue-300/40 dark:bg-blue-400/20 blur-2xl -z-10" />
        </div>
      </div>

      {/* Served */}
      <div
        className="
          group bg-gradient-to-br 
          from-emerald-100/70 to-emerald-200/40 
          dark:from-emerald-600/20 dark:to-emerald-800/20
          backdrop-blur-sm 
          border border-emerald-300 dark:border-emerald-500/30 
          rounded-xl sm:rounded-2xl p-3 sm:p-5 
          min-w-[90px] sm:min-w-[140px] text-center 
          hover:scale-105 transition-all duration-300 
          hover:shadow-2xl hover:shadow-emerald-500/20
        "
      >
        <div className="flex items-center justify-center gap-2 mb-2 sm:mb-3">
          <div
            className="
              p-1 sm:p-2 
              bg-emerald-200/70 dark:bg-emerald-500/20 
              rounded-lg group-hover:bg-emerald-300/80 dark:group-hover:bg-emerald-500/30 
              transition-colors
            "
          >
            <Users className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-700 dark:text-emerald-400" />
          </div>
        </div>
        <p className="text-[10px] sm:text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-widest mb-1 sm:mb-2">
          Served
        </p>
        <div className="relative">
          <p className="text-3xl sm:text-4xl lg:text-5xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
            {served}
          </p>
          <div className="absolute inset-0 bg-emerald-300/40 dark:bg-emerald-400/20 blur-2xl -z-10" />
        </div>
      </div>

      {/* Avg Time */}
      <div
        className="
          group bg-gradient-to-br 
          from-purple-100/70 to-purple-200/40 
          dark:from-purple-600/20 dark:to-purple-800/20
          backdrop-blur-sm 
          border border-purple-300 dark:border-purple-500/30 
          rounded-xl sm:rounded-2xl p-3 sm:p-5 
          min-w-[90px] sm:min-w-[140px] text-center 
          hover:scale-105 transition-all duration-300 
          hover:shadow-2xl hover:shadow-purple-500/20
        "
      >
        <div className="flex items-center justify-center gap-2 mb-2 sm:mb-3">
          <div
            className="
              p-1 sm:p-2 
              bg-purple-200/70 dark:bg-purple-500/20 
              rounded-lg group-hover:bg-purple-300/80 dark:group-hover:bg-purple-500/30 
              transition-colors
            "
          >
            <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-purple-700 dark:text-purple-400" />
          </div>
        </div>
        <p className="text-[10px] sm:text-xs font-bold text-purple-700 dark:text-purple-300 uppercase tracking-widest mb-1 sm:mb-2">
          Avg. Time
        </p>
        <div className="relative">
          <p className="text-xl sm:text-2xl lg:text-3xl font-black text-purple-700 dark:text-purple-400">
            {formatAvgTime(avgTime)}
          </p>
          <div className="absolute inset-0 bg-purple-300/40 dark:bg-purple-400/20 blur-2xl -z-10" />
        </div>
      </div>
    </div>
  );
}