"use client";

import { RefObject } from "react";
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
}

// this replaces CounterCollageRed inline, but logic is the same as your original
function CounterCollageRed({
  counters,
  displayData,
}: {
  counters: CounterData[];
  displayData: DisplayData;
}) {
  const count = counters.length;

  // each card row gets a share of the available height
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

            return (
             <div
  key={counter.CountersID}
  className="flex h-full flex-col justify-between rounded-2xl border border-border bg-background/95 px-4 py-2 shadow-sm" // ⬅️ was py-3
>
  <div className="flex items-center gap-4">
    {/* Counter column unchanged */}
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
          className="mt-1 flex min-h-[3rem] items-center justify-center rounded-md bg-slate-100 px-3 py-2 text-2xl md:text-3xl font-black tracking-[0.4em] text-slate-900" // ⬅️ min-h a bit smaller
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
}: Design1LayoutProps) {
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-black">
      <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

      <Header currentTime={currentTime} variant="red" />

      <div className="flex flex-1 gap-3 overflow-hidden p-2">
        {/* Left: video + waiting */}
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

        {/* Right: original collage, only row heights fixed */}
        <div className="w-2/3 overflow-hidden">
          <CounterCollageRed
            counters={counters}
            displayData={displayData}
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
