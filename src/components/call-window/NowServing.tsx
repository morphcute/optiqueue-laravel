// components/call-window/NowServing.tsx
import { Bell, Clock } from "lucide-react";

type NowServingProps = {
  ticketNumber: string;
  callsRemaining: number;
  pulseAnimation: boolean;
};

export function NowServing({
  ticketNumber,
  callsRemaining,
  pulseAnimation,
}: NowServingProps) {
  return (
    <div className="relative group">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-200/40 via-purple-200/40 to-blue-200/40 dark:from-blue-600/20 dark:via-purple-600/20 dark:to-blue-600/20 rounded-2xl sm:rounded-3xl blur-2xl group-hover:blur-3xl transition-all duration-500" />
      <div className="relative bg-gradient-to-br from-white/90 via-slate-100/80 to-slate-50/90 dark:from-slate-800/90 dark:via-slate-800/80 dark:to-slate-900/90 backdrop-blur-xl border-2 border-slate-200 dark:border-slate-700/50 rounded-2xl sm:rounded-3xl p-6 sm:p-12 text-center shadow-2xl overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 dark:from-blue-500 dark:via-purple-500 dark:to-blue-500 animate-pulse" />

        <div className="flex items-center justify-center gap-2 sm:gap-3 mb-4 sm:mb-6">
          <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 bg-emerald-500 rounded-full animate-pulse" />
          <p className="text-base sm:text-xl font-bold text-slate-600 dark:text-slate-400 uppercase tracking-[0.2em] sm:tracking-[0.3em]">
            Now Serving
          </p>
          <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 bg-emerald-500 rounded-full animate-pulse" />
        </div>

        <div
          className={`relative mb-6 sm:mb-8 transition-all duration-500 ${
            pulseAnimation ? "scale-110" : "scale-100"
          }`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-blue-300/40 via-purple-300/40 to-blue-300/40 dark:from-blue-500/20 dark:via-purple-500/20 dark:to-blue-500/20 rounded-2xl sm:rounded-3xl blur-3xl animate-pulse" />
          <div className="relative bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 border-2 sm:border-4 border-blue-300 dark:border-blue-500/30 rounded-2xl sm:rounded-3xl p-6 sm:p-10 shadow-inner">
            <p className="text-4xl sm:text-6xl lg:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 dark:from-blue-400 dark:via-purple-400 dark:to-blue-400 tracking-wider font-mono animate-pulse break-all">
              {ticketNumber || "---"}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 flex-wrap">
          <div className="flex items-center gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-slate-100/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-full">
            <Bell className="w-3 h-3 sm:w-4 sm:h-4 text-yellow-500 dark:text-yellow-400 animate-pulse" />
            <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
              Calls Remaining:
            </span>
            <span className="text-base sm:text-lg font-black text-yellow-600 dark:text-yellow-400 tabular-nums">
              {callsRemaining}
            </span>
          </div>

          {ticketNumber && (
            <div className="flex items-center gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-blue-100/80 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-full">
              <Clock className="w-3 h-3 sm:w-4 sm:h-4 text-blue-600 dark:text-blue-400" />
              <span className="text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-300">
                Serving
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}