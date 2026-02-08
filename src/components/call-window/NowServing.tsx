import { Bell, Clock, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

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
      {/* Dynamic Background Glow */}
      <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-3xl blur-2xl opacity-30 group-hover:opacity-60 transition duration-1000 animate-tilt" />
      
      <div className="relative bg-white/90 dark:bg-slate-900/90 backdrop-blur-3xl border border-white/20 dark:border-slate-700/50 rounded-3xl p-8 sm:p-12 text-center shadow-2xl ring-1 ring-black/5 dark:ring-white/10 overflow-hidden">
        
        {/* Top Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500" />

        {/* Header Section */}
        <div className="flex items-center justify-center gap-3 mb-8 sm:mb-10 relative z-10">
          <motion.div 
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="h-2.5 w-2.5 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]"
          />
          <p className="text-sm sm:text-base font-black text-slate-500 dark:text-slate-400 uppercase tracking-[0.3em]">
            Now Serving
          </p>
          <motion.div 
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 2, delay: 1 }}
            className="h-2.5 w-2.5 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]"
          />
        </div>

        {/* Main Ticket Display */}
        <div className="relative mb-10 min-h-[140px] flex items-center justify-center z-20">
          <AnimatePresence mode="wait">
            {ticketNumber ? (
              <motion.div
                key={ticketNumber}
                initial={{ scale: 0.8, opacity: 0, y: 20 }}
                animate={{ 
                  scale: pulseAnimation ? 1.1 : 1, 
                  opacity: 1, 
                  y: 0 
                }}
                exit={{ scale: 0.8, opacity: 0, y: -20 }}
                transition={{ 
                  type: "spring", 
                  stiffness: 400, 
                  damping: 25,
                  scale: {
                    repeat: pulseAnimation ? 2 : 0,
                    repeatType: "reverse",
                    duration: 0.3
                  }
                }}
                className="relative"
              >
                {/* Text Glow Layer */}
                <div className="absolute inset-0 blur-2xl bg-gradient-to-r from-blue-500/30 to-purple-500/30 rounded-full" />
                
                <p className="relative z-50 text-7xl sm:text-8xl lg:text-9xl font-black tracking-tighter font-mono text-slate-900 dark:text-white drop-shadow-2xl">
                  {ticketNumber}
                </p>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-600"
              >
                <Sparkles className="w-12 h-12 mb-3 opacity-50" />
                <p className="text-xl font-bold tracking-wide">Waiting for ticket...</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Info */}
        <div className="flex items-center justify-center gap-4 flex-wrap relative z-10">
          {/* Calls Remaining Pill */}
          <div className="flex items-center gap-3 px-5 py-3 bg-amber-50/80 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 rounded-2xl shadow-sm backdrop-blur-md">
            <div className="p-1.5 bg-amber-100 dark:bg-amber-900/40 rounded-lg">
              <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex flex-col items-start">
              <span className="text-[10px] font-bold text-amber-600/80 dark:text-amber-400/80 uppercase tracking-wider leading-none mb-0.5">
                Remaining
              </span>
              <span className="text-lg font-black text-amber-700 dark:text-amber-400 leading-none">
                {callsRemaining}
              </span>
            </div>
          </div>

          {/* Status Pill */}
          {ticketNumber && (
            <div className="flex items-center gap-3 px-5 py-3 bg-blue-50/80 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/50 rounded-2xl shadow-sm backdrop-blur-md">
              <div className="p-1.5 bg-blue-100 dark:bg-blue-900/40 rounded-lg">
                <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex flex-col items-start">
                <span className="text-[10px] font-bold text-blue-600/80 dark:text-blue-400/80 uppercase tracking-wider leading-none mb-0.5">
                  Status
                </span>
                <span className="text-sm font-bold text-blue-700 dark:text-blue-300 leading-none">
                  In Progress
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
