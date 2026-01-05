"use client";

import { CounterData } from "@/types/queue";

interface CounterCardProps {
  counter: CounterData;
  index: number;
  service: string;
  ticket: string;
  variant?: "red" | "purple";
}

export default function CounterCard({
  counter,
  index,
  service,
  ticket,
  variant = "red",
}: CounterCardProps) {
  if (variant === "purple") {
    return (
      <div className="flex flex-col justify-between rounded-2xl border border-purple-200 bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-3 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex flex-col items-center justify-center">
            <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-purple-700">
              Counter
            </span>
            <span className="mt-1 inline-flex h-10 w-10 items-center justify-center rounded-md bg-gradient-to-br from-purple-600 to-pink-600 text-base md:text-lg font-bold text-white shadow">
              {index + 1}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-purple-700">
              Service
            </span>
            <div className="mt-1 w-full rounded-md border border-purple-200 bg-white px-2 py-1.5">
              <p className="truncate text-base md:text-lg font-semibold text-slate-800">
                {service}
              </p>
            </div>

            <div className="mt-3">
              <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-purple-700">
                Ticket
              </span>
              {ticket ? (
                <div
                  id={`prionumber-${index}`}
                  className="mt-1 flex min-h-[3rem] items-center justify-center rounded-md bg-gradient-to-r from-purple-600 to-pink-600 px-2 py-2 text-2xl md:text-3xl font-black tracking-[0.3em] text-white shadow-md"
                >
                  {ticket}
                </div>
              ) : (
                <div className="mt-1 flex min-h-[3rem] items-center justify-center rounded-md bg-slate-200 text-lg font-semibold text-slate-400">
                  —
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-border bg-background/95 px-4 py-3 shadow-sm">
      <div className="flex items-center gap-4">
        <div className="flex flex-col items-center justify-center">
          <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-muted-foreground">
            Counter
          </span>
          <span className="mt-1 inline-flex h-10 w-10 items-center justify-center rounded-md bg-primary text-base md:text-lg font-bold text-primary-foreground">
            {index + 1}
          </span>
        </div>

        <div className="flex-1 flex gap-4 items-center">
          <div className="flex-1">
            <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-muted-foreground">
              Ticket
            </span>
            <div
              id={`prionumber-${index}`}
              className="mt-1 flex min-h-[3.2rem] items-center justify-center rounded-md bg-slate-100 px-3 py-2 text-2xl md:text-3xl font-black tracking-[0.4em] text-slate-900"
            >
              {ticket || "—"}
            </div>
          </div>

          <div className="w-[40%] min-w-[180px]">
            <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-muted-foreground">
              Service
            </span>
            <div className="mt-1 w-full rounded-md border border-border bg-card px-2 py-1.5">
              <p className="truncate text-base md:text-lg font-medium text-foreground">
                {service}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
