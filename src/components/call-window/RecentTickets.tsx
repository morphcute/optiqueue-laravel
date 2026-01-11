// components/call-window/RecentTickets.tsx
import { History } from "lucide-react";

type RecentTicket = {
  number: string;
  time: string;
  timestamp: number;
};

type RecentTicketsProps = {
  tickets: RecentTicket[];
};

export function RecentTickets({ tickets }: RecentTicketsProps) {
  if (tickets.length === 0) return null;

  return (
    <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-lg">
      <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase mb-3 flex items-center gap-2">
        <History className="w-4 h-4" />
        Recently Served
      </h3>
      <div className="space-y-2">
        {tickets.map((ticket, i) => (
          <div
            key={i}
            className="flex items-center justify-between px-4 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-lg transition-all hover:scale-[1.02]"
          >
            <span className="font-mono font-bold text-slate-900 dark:text-white">{ticket.number}</span>
            <span className="text-xs text-slate-500 tabular-nums">{ticket.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}