"use client";

import { DepartmentTickets } from "@/types/queue";

interface WaitingTicketsProps {
  departmentTickets: DepartmentTickets;
  variant?: "default" | "red" | "maroon" | "glass";
}

export default function WaitingTickets({
  departmentTickets,
  variant = "default",
}: WaitingTicketsProps) {
  if (Object.keys(departmentTickets).length === 0) return null;

  const headerStyles = {
    default: "border-b border-border px-3 py-1.5",
    red: "border-b-2 border-red-700 px-3 py-2 bg-red-700",
    maroon: "border-b border-[#800000] px-3 py-1.5 bg-[#800000]",
    glass: "border-b border-white/10 px-4 py-3 bg-white/5 backdrop-blur-md",
  };

  const headerTextStyles = {
    default: "text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground",
    red: "text-xs sm:text-sm font-semibold uppercase tracking-[0.25em] text-white text-center",
    maroon: "text-xs sm:text-sm font-semibold uppercase tracking-[0.25em] text-white text-center",
    glass: "text-sm sm:text-base font-bold uppercase tracking-[0.25em] text-white text-center drop-shadow-md",
  };

  const containerStyles = {
    default: "rounded-xl border border-border bg-card shadow-sm",
    red: "rounded-xl border-2 border-red-700 bg-white shadow-md",
    maroon: "rounded-xl border-2 border-[#800000] bg-white shadow-md",
    glass: "rounded-2xl border border-white/10 bg-black/20 backdrop-blur-xl shadow-2xl overflow-hidden",
  };

  return (
    <div className={`flex-shrink-0 ${containerStyles[variant]}`}>
      <div className={headerStyles[variant]}>
        <h2 className={headerTextStyles[variant]}>
          {variant === "default" ? "Waiting" : "WAITING"}
        </h2>
      </div>
      <div className="grid max-h-[180px] grid-cols-3 gap-2 overflow-y-auto p-3 custom-scrollbar">
        {Object.entries(departmentTickets).map(([dept, tickets]) => (
          <div key={dept} className="space-y-1.5">
            <div className={`rounded-lg px-2 py-1 text-center text-[10px] sm:text-xs font-bold uppercase tracking-wide ${variant === 'glass' ? 'bg-white/10 text-white border border-white/5' : 'bg-primary text-primary-foreground'}`}>
              {dept}
            </div>
            {(tickets as string[]).slice(0, 3).map((ticket, idx) => (
              <div
                key={idx}
                className={`rounded-lg px-2 py-1.5 text-center text-sm sm:text-base font-black tracking-widest shadow-sm ${
                  ticket === "-"
                    ? "bg-muted text-muted-foreground"
                    : idx === 0
                    ? variant === 'glass' ? "bg-amber-400 text-black shadow-[0_0_10px_rgba(251,191,36,0.5)]" : "bg-yellow-400 text-slate-900"
                    : variant === 'glass' ? "bg-white/20 text-white border border-white/10" : "bg-blue-200 text-slate-900"
                }`}
              >
                {ticket}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
