// src/components/display/layouts/Design1Layout.tsx
"use client";

import { RefObject } from "react";
import { Coffee, Clock } from "lucide-react";
import {
  CounterData,
  DisplayData,
  DepartmentTickets,
  Video,
} from "@/types/queue";
import Header from "../Header";
import Footer from "../Footer";
import VideoPlayer from "../VideoPlayer";
import WaitingTickets from "../WaitingTickets";

interface Design1LayoutProps {
  counters: CounterData[];
  displayData: DisplayData;
  videos: Video[];
  currentVideoIndex: number;
  departmentTickets: DepartmentTickets;
  currentTime: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  audioRef: RefObject<HTMLAudioElement | null>;
  isCounterOnBreak?: (counterId: number) => boolean;
  getCounterBreakInfo?: (counterId: number) => any;
  getBreakTimeRemaining?: (counterId: number) => string;
}

function CounterCollageRed({
  counters,
  displayData,
  isCounterOnBreak,
  getCounterBreakInfo,
  getBreakTimeRemaining,
}: {
  counters: CounterData[];
  displayData: DisplayData;
  isCounterOnBreak?: (counterId: number) => boolean;
  getCounterBreakInfo?: (counterId: number) => any;
  getBreakTimeRemaining?: (counterId: number) => string;
}) {
  const count = counters.length;
  const rowClass =
    count > 0
      ? `auto-rows-[minmax(${100 / count}%,1fr)]`
      : "auto-rows-[minmax(220px,1fr)]";

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="border-b border-border px-4 py-2.5">
        <h2 className="text-center text-base md:text-lg font-semibold uppercase tracking-[0.25em] text-muted-foreground">
          Service Status
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        <div className={`grid w-full gap-3 grid-cols-1 ${rowClass}`}>
          {counters.map((counter, index) => {
            const service = displayData[index]?.service || "—";
            const ticket = displayData[index]?.ticket || "";
            const onBreak = isCounterOnBreak?.(counter.CountersID);
            const breakInfo = getCounterBreakInfo?.(counter.CountersID);
            const timeRemaining = getBreakTimeRemaining?.(counter.CountersID);

            if (onBreak) {
              return (
                <div
                  key={counter.CountersID}
                  className="flex h-full flex-col justify-between rounded-2xl border-2 border-orange-400 bg-gradient-to-br from-orange-50 to-orange-100 px-4 py-2 shadow-lg"
                >
                  <div className="flex items-center gap-4">
                    {/* Counter Number */}
                    <div className="flex flex-col items-center justify-center">
                      <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-orange-700">
                        Counter
                      </span>
                      <span className="mt-1 inline-flex h-10 w-10 items-center justify-center rounded-md bg-orange-500 text-base md:text-lg font-bold text-white">
                        {index + 1}
                      </span>
                    </div>

                    {/* Break Status */}
                    <div className="flex-1 flex items-center justify-center gap-3 bg-orange-200/50 rounded-xl py-3 px-4 border border-orange-300">
                      <Coffee className="w-6 h-6 text-orange-600 animate-pulse" />
                      <div className="text-center">
                        <p className="text-lg md:text-xl font-black text-orange-900 uppercase tracking-wider">
                          On Break
                        </p>
                        {breakInfo?.breakReason && (
                          <p className="text-sm font-semibold text-orange-700">
                            {breakInfo.breakReason}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Timer */}
                    {timeRemaining && (
                      <div className="flex items-center gap-2 bg-orange-300/50 rounded-lg px-4 py-2 border border-orange-400">
                        <Clock className="w-5 h-5 text-orange-700" />
                        <div className="text-center">
                          <p className="text-xs text-orange-700 font-semibold">Returns in</p>
                          <p className="text-lg font-black text-orange-900 font-mono">
                            {timeRemaining}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={counter.CountersID}
                className="flex h-full flex-col justify-between rounded-2xl border border-border bg-background/95 px-4 py-2 shadow-sm"
              >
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
                        className="mt-1 flex min-h-[3rem] items-center justify-center rounded-md bg-slate-100 px-3 py-2 text-2xl md:text-3xl font-black tracking-[0.4em] text-slate-900"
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
          })}
        </div>
      </div>
    </div>
  );
}

export default function Design1Layout({
  counters,
  displayData,
  videos,
  currentVideoIndex,
  departmentTickets,
  currentTime,
  videoRef,
  audioRef,
  isCounterOnBreak,
  getCounterBreakInfo,
  getBreakTimeRemaining,
}: Design1LayoutProps) {
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-black">
      <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

      <Header currentTime={currentTime} variant="red" />

      <div className="flex flex-1 gap-3 overflow-hidden p-2">
        <div className="flex w-1/3 flex-col gap-3 overflow-hidden">
          <VideoPlayer
            videoRef={videoRef}
            videos={videos}
            currentVideoIndex={currentVideoIndex}
            variant="default"
          />

          <WaitingTickets
            departmentTickets={departmentTickets}
            variant="default"
          />
        </div>

        <div className="w-2/3 overflow-hidden">
          <CounterCollageRed
            counters={counters}
            displayData={displayData}
            isCounterOnBreak={isCounterOnBreak}
            getCounterBreakInfo={getCounterBreakInfo}
            getBreakTimeRemaining={getBreakTimeRemaining}
          />
        </div>
      </div>

      <Footer variant="red" />

      <style jsx>{`
        @keyframes pulse-custom {
          0%,
          100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.5;
            transform: scale(1.08);
          }
        }
        :global(.animate-pulse-custom) {
          animation: pulse-custom 0.6s ease-in-out 5;
        }
      `}</style>
    </div>
  );
}