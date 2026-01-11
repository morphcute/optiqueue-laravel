// components/call-window/StatisticsPanel.tsx
import { BarChart3, X } from "lucide-react";

type StatisticsPanelProps = {
  isOpen: boolean;
  onClose: () => void;
  totalQueue: number;
  served: number;
  avgTime: string;
  ticketsPerMinute: number;
  sessionTime: number;
};

export function StatisticsPanel({
  isOpen,
  onClose,
  totalQueue,
  served,
  avgTime,
  ticketsPerMinute,
  sessionTime,
}: StatisticsPanelProps) {
  if (!isOpen) return null;

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="bg-gradient-to-br from-white via-blue-50/50 to-white dark:from-slate-800 dark:via-blue-900/20 dark:to-slate-800 backdrop-blur-xl border border-slate-200 dark:border-slate-700 rounded-xl sm:rounded-2xl p-6 shadow-2xl">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          Session Statistics
        </h3>
        <button
          onClick={onClose}
          className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
        >
          <X className="w-5 h-5 text-slate-500" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-100 to-blue-200/50 dark:from-blue-900/30 dark:to-blue-800/30 border border-blue-200 dark:border-blue-700/50 rounded-xl p-4">
          <p className="text-xs font-bold text-blue-700 dark:text-blue-300 uppercase mb-2">Total Queue</p>
          <p className="text-3xl font-black text-blue-700 dark:text-blue-400 tabular-nums">{totalQueue}</p>
        </div>

        <div className="bg-gradient-to-br from-emerald-100 to-emerald-200/50 dark:from-emerald-900/30 dark:to-emerald-800/30 border border-emerald-200 dark:border-emerald-700/50 rounded-xl p-4">
          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase mb-2">Served</p>
          <p className="text-3xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">{served}</p>
        </div>

        <div className="bg-gradient-to-br from-purple-100 to-purple-200/50 dark:from-purple-900/30 dark:to-purple-800/30 border border-purple-200 dark:border-purple-700/50 rounded-xl p-4">
          <p className="text-xs font-bold text-purple-700 dark:text-purple-300 uppercase mb-2">Avg Time</p>
          <p className="text-3xl font-black text-purple-700 dark:text-purple-400">{avgTime}<span className="text-xl">m</span></p>
        </div>

        <div className="bg-gradient-to-br from-orange-100 to-orange-200/50 dark:from-orange-900/30 dark:to-orange-800/30 border border-orange-200 dark:border-orange-700/50 rounded-xl p-4">
          <p className="text-xs font-bold text-orange-700 dark:text-orange-300 uppercase mb-2">Rate</p>
          <p className="text-3xl font-black text-orange-700 dark:text-orange-400 tabular-nums">{ticketsPerMinute}<span className="text-base">/m</span></p>
        </div>

        <div className="col-span-2 sm:col-span-4 bg-gradient-to-r from-slate-100 to-slate-200/50 dark:from-slate-800 dark:to-slate-700/50 border border-slate-200 dark:border-slate-600 rounded-xl p-4">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-2">Session Duration</p>
          <p className="text-2xl font-black text-slate-900 dark:text-white font-mono">{formatTime(sessionTime)}</p>
        </div>
      </div>
    </div>
  );
}