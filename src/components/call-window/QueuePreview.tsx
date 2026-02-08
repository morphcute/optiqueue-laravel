// components/call-window/QueuePreview.tsx
import { History, List } from "lucide-react";

type QueuePreviewProps = {
  nextInQueue: string[];
};

export function QueuePreview({ nextInQueue }: QueuePreviewProps) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg p-6 col-span-1 md:col-span-2">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <List className="w-5 h-5 text-slate-600 dark:text-slate-400" />
        </div>
        <h3 className="font-bold text-slate-700 dark:text-slate-300">Upcoming Queue</h3>
      </div>

      {nextInQueue.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-slate-400 dark:text-slate-500">
          <History className="w-8 h-8 mb-2 opacity-50" />
          <p className="text-sm">Queue is empty</p>
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
          {nextInQueue.map((ticket, i) => (
            <div
              key={i}
              className={`
                flex-shrink-0 flex flex-col items-center justify-center 
                w-24 h-24 rounded-2xl border-2 
                transition-all duration-300
                ${
                  i === 0
                    ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800"
                    : "bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-700"
                }
              `}
            >
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                {i === 0 ? "Next" : `#${i + 1}`}
              </span>
              <span 
                className={`font-mono font-black text-xl ${
                  i === 0 
                    ? "text-emerald-600 dark:text-emerald-400" 
                    : "text-slate-700 dark:text-slate-300"
                }`}
              >
                {ticket}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
