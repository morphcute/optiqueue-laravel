"use client";

import { DepartmentTickets } from "@/types/queue";

interface WaitingTicketsProps {
  departmentTickets: DepartmentTickets;
  variant?: "default" | "red" | "maroon";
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
  };

  const headerTextStyles = {
    default: "text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground",
    red: "text-xs sm:text-sm font-semibold uppercase tracking-[0.25em] text-white text-center",
    maroon: "text-xs sm:text-sm font-semibold uppercase tracking-[0.25em] text-white text-center",
  };

  const containerStyles = {
    default: "rounded-xl border border-border bg-card shadow-sm",
    red: "rounded-xl border-2 border-red-700 bg-white shadow-md",
    maroon: "rounded-xl border-2 border-[#800000] bg-white shadow-md",
  };

  return (
    <div className={`flex-shrink-0 ${containerStyles[variant]}`}>
      <div className={headerStyles[variant]}>
        <h2 className={headerTextStyles[variant]}>
          {variant === "default" ? "Waiting" : "WAITING"}
        </h2>
      </div>
      <div className="grid max-h-[130px] grid-cols-3 gap-1.5 overflow-y-auto p-2">
        {Object.entries(departmentTickets).map(([dept, tickets]) => (
          <div key={dept} className="space-y-1">
            <div className="rounded-md bg-primary px-1.5 py-1 text-center text-[11px] font-semibold uppercase tracking-wide text-primary-foreground">
              {dept}
            </div>
            {(tickets as string[]).slice(0, 2).map((ticket, idx) => (
              <div
                key={idx}
                className={`rounded-md px-1.5 py-1 text-center text-xs font-bold ${
                  ticket === "-"
                    ? "bg-muted text-muted-foreground"
                    : idx === 0
                    ? "bg-yellow-400 text-slate-900"
                    : "bg-blue-200 text-slate-900"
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
