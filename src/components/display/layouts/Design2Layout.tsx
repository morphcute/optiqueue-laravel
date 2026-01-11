// src/components/display/layouts/Design2Layout.tsx
"use client";

import { RefObject } from "react";
import Image from "next/image";
import { Coffee, Clock } from "lucide-react";
import {
  CounterData,
  DisplayData,
  DepartmentTickets,
  Video,
} from "@/types/queue";
import Footer from "../Footer";
import VideoPlayer from "../VideoPlayer";
import WaitingTickets from "../WaitingTickets";

interface Design2LayoutProps {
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

function CounterCardWithBreak({
  counter,
  index,
  service,
  ticket,
  onBreak,
  breakInfo,
  timeRemaining,
}: {
  counter: CounterData;
  index: number;
  service: string;
  ticket: string;
  onBreak: boolean;
  breakInfo: any;
  timeRemaining: string;
}) {
  if (onBreak) {
    return (
      <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-xl border-2 border-orange-400 bg-gradient-to-br from-orange-100 via-orange-50 to-orange-100 p-4 shadow-xl">
        {/* Animated background */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(251,146,60,0.1)_1px,_transparent_1px)] bg-[length:20px_20px]" />
        
        <div className="relative z-10 space-y-3">
          {/* Counter Badge */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-lg shadow-lg">
              <span className="text-xs font-bold uppercase tracking-wide">Counter</span>
              <span className="text-2xl font-black">{index + 1}</span>
            </div>
            <Coffee className="w-8 h-8 text-orange-600 animate-pulse" />
          </div>

          {/* Break Status */}
          <div className="flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm rounded-xl py-4 px-3 border border-orange-300 shadow-inner">
            <p className="text-2xl md:text-3xl font-black text-orange-600 uppercase tracking-wider mb-1">
              On Break
            </p>
            {breakInfo?.breakReason && (
              <p className="text-sm font-semibold text-orange-700">
                {breakInfo.breakReason}
              </p>
            )}
          </div>

          {/* Timer */}
          {timeRemaining && (
            <div className="flex items-center justify-center gap-2 bg-orange-200/70 rounded-lg py-2 px-3 border border-orange-300">
              <Clock className="w-5 h-5 text-orange-700" />
              <div className="text-center">
                <p className="text-xs text-orange-700 font-semibold">Returns in</p>
                <p className="text-xl font-black text-orange-900 font-mono">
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
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-xl border-2 border-purple-400 bg-gradient-to-br from-purple-100 via-purple-50 to-indigo-50 p-4 shadow-xl">
      <div className="relative z-10 space-y-2">
        <div className="flex items-center justify-between">
          <div className="rounded-lg bg-gradient-to-br from-purple-600 to-indigo-600 px-4 py-2 shadow-lg">
            <div className="text-xs font-bold uppercase tracking-wide text-purple-100">
              Counter
            </div>
            <div className="text-center text-2xl font-black text-white">
              {index + 1}
            </div>
          </div>
          <div className="rounded-lg border border-purple-300 bg-white/70 px-3 py-2">
            <div className="text-xs font-bold uppercase tracking-wide text-purple-700">
              Service
            </div>
            <div className="text-center text-sm font-bold text-purple-900">
              {service}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-purple-300 bg-white/80 py-4 px-3 shadow-inner">
          <div className="text-xs font-bold uppercase tracking-wide text-purple-600 mb-1">
            Now Serving
          </div>
          <div
            id={`prionumber-${index}`}
            className="text-3xl md:text-4xl font-black tracking-[0.3em] text-purple-900"
          >
            {ticket || "—"}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Design2Layout({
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
}: Design2LayoutProps) {
  const rows = Math.max(1, Math.ceil(counters.length / 2));
  const autoRowHeight =
    counters.length > 0
      ? `minmax(${100 / rows}%, 1fr)`
      : "minmax(180px,1fr)";

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

      <div className="flex-shrink-0 border-b-4 border-purple-400 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 shadow-2xl">
        <div className="flex items-center justify-between gap-6 px-6 py-4">
          <div className="flex-shrink-0">
            <Image
              src="/assets/img/OptiQueue.png"
              alt="Logo"
              width={60}
              height={60}
              className="rounded-lg shadow-lg"
            />
          </div>
          <div className="flex-1 text-center">
            <h1 className="text-4xl font-black tracking-tighter text-white drop-shadow-lg">
              OptiQueue
            </h1>
            <p className="mt-1 text-sm font-semibold text-purple-100">
              MANUEL S. ENVERGA UNIVERSITY FOUNDATION
            </p>
          </div>
          <div className="flex-shrink-0 rounded-xl bg-white/10 px-4 py-2 backdrop-blur-sm">
            <span className="font-mono text-lg font-bold text-white">
              {currentTime}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 gap-6 overflow-hidden p-6">
        <div className="flex h-full w-[40%] flex-col gap-4">
          <VideoPlayer
            videoRef={videoRef}
            videos={videos}
            currentVideoIndex={currentVideoIndex}
            variant="purple"
          />

          <WaitingTickets
            departmentTickets={departmentTickets}
            variant="default"
          />
        </div>

        <div className="h-full w-[60%] overflow-hidden">
          <div className="flex h-full flex-col overflow-hidden rounded-2xl border-4 border-purple-500 bg-card shadow-2xl">
            <div className="border-b border-border bg-slate-50/60 px-4 py-2.5">
              <h2 className="text-center text-base md:text-lg font-semibold uppercase tracking-[0.25em] text-slate-600">
                Service Status
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3">
              <div
                className="grid w-full grid-cols-1 gap-3 md:grid-cols-2"
                style={{ gridAutoRows: autoRowHeight }}
              >
                {counters.map((counter, index) => {
                  const service = displayData[index]?.service || "—";
                  const ticket = displayData[index]?.ticket || "";
                  const onBreak = isCounterOnBreak?.(counter.CountersID) || false;
                  const breakInfo = getCounterBreakInfo?.(counter.CountersID);
                  const timeRemaining = getBreakTimeRemaining?.(counter.CountersID) || "";

                  return (
                    <CounterCardWithBreak
                      key={counter.CountersID}
                      counter={counter}
                      index={index}
                      service={service}
                      ticket={ticket}
                      onBreak={onBreak}
                      breakInfo={breakInfo}
                      timeRemaining={timeRemaining}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer variant="purple" />

      <style jsx>{`
        @keyframes pulse-custom {
          0%,
          100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.5;
            transform: scale(1.05);
          }
        }
        :global(.animate-pulse-custom) {
          animation: pulse-custom 0.6s ease-in-out 5;
        }
      `}</style>
    </div>
  );
}