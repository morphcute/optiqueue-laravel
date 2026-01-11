// components/call-window/QueuePreview.tsx
import { History } from "lucide-react";

type QueuePreviewProps = {
  nextInQueue: string[];
};

export function QueuePreview({ nextInQueue }: QueuePreviewProps) {
  if (nextInQueue.length === 0) return null;

  return (
    <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-lg">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase flex items-center gap-2">
          <History className="w-4 h-4" />
          Next in Queue
        </h3>
        <span className="text-xs text-slate-500 px-3 py-1 bg-slate-100 dark:bg-slate-900/50 rounded-full">
          Live Preview
        </span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {nextInQueue.map((ticket, i) => (
          <div
            key={i}
            className="flex-shrink-0 px-6 py-3 bg-gradient-to-r from-slate-100 to-slate-200/50 dark:from-slate-700 dark:to-slate-800/50 border border-slate-300 dark:border-slate-600 rounded-lg"
            style={{ opacity: 1 - (i * 0.15) }}
          >
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">#{i + 1}</p>
            <p className="text-lg font-black text-slate-900 dark:text-white font-mono">{ticket}</p>
          </div>
        ))}
      </div>
    </div>
  );
}