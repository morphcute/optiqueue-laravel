// components/display/CounterCard.tsx
"use client";

import { Coffee, Clock } from "lucide-react";
import { CounterData } from "@/types/queue";

interface CounterCardProps {
  counter: CounterData;
  index: number;
  service: string;
  ticket: string;
  variant?: "red" | "purple";
  isOnBreak?: boolean;
  breakReason?: string;
  breakTimeRemaining?: string;
}

export default function CounterCard({
  counter,
  index,
  service,
  ticket,
  variant = "red",
  isOnBreak = false,
  breakReason,
  breakTimeRemaining,
}: CounterCardProps) {
  // Break card for purple variant
  if (isOnBreak && variant === "purple") {
    return (
      <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border-2 border-orange-400 bg-gradient-to-br from-orange-100 via-orange-50 to-orange-100 p-4 shadow-xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(251,146,60,0.1)_1px,_transparent_1px)] bg-[length:20px_20px]" />
        
        <div className="relative z-10 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-lg shadow-lg">
              <span className="text-xs font-bold uppercase tracking-wide">Counter</span>
              <span className="text-2xl font-black">{index + 1}</span>
            </div>
            <Coffee className="w-8 h-8 text-orange-600 animate-pulse" />
          </div>

          <div className="flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm rounded-xl py-4 px-3 border border-orange-300 shadow-inner">
            <p className="text-2xl md:text-3xl font-black text-orange-600 uppercase tracking-wider mb-1">
              On Break
            </p>
            {breakReason && (
              <p className="text-sm font-semibold text-orange-700">
                {breakReason}
              </p>
            )}
          </div>

          {breakTimeRemaining && (
            <div className="flex items-center justify-center gap-2 bg-orange-200/70 rounded-lg py-2 px-3 border border-orange-300">
              <Clock className="w-5 h-5 text-orange-700" />
              <div className="text-center">
                <p className="text-xs text-orange-700 font-semibold">Returns in</p>
                <p className="text-xl font-black text-orange-900 font-mono">
                  {breakTimeRemaining}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Break card for red/default variant
  if (isOnBreak) {
    return (
      <div className="flex h-full flex-col justify-between rounded-2xl border-2 border-orange-400 bg-gradient-to-br from-orange-50 to-orange-100 px-4 py-3 shadow-lg">
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-center justify-center">
            <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-orange-700">
              Counter
            </span>
            <span className="mt-1 inline-flex h-10 w-10 items-center justify-center rounded-md bg-orange-500 text-base md:text-lg font-bold text-white">
              {index + 1}
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center gap-3 bg-orange-200/50 rounded-xl py-3 px-4 border border-orange-300">
            <Coffee className="w-6 h-6 text-orange-600 animate-pulse" />
            <div className="text-center">
              <p className="text-lg md:text-xl font-black text-orange-900 uppercase tracking-wider">
                On Break
              </p>
              {breakReason && (
                <p className="text-sm font-semibold text-orange-700">
                  {breakReason}
                </p>
              )}
            </div>
          </div>

          {breakTimeRemaining && (
            <div className="flex items-center gap-2 bg-orange-300/50 rounded-lg px-4 py-2 border border-orange-400">
              <Clock className="w-5 h-5 text-orange-700" />
              <div className="text-center">
                <p className="text-xs text-orange-700 font-semibold">Returns in</p>
                <p className="text-lg font-black text-orange-900 font-mono">
                  {breakTimeRemaining}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Normal purple variant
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

  // Normal red/default variant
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