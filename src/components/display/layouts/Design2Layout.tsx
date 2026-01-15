"use client";

import { RefObject, useState, useEffect, useRef } from "react";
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
  isBlinking,
  totalCounters,
}: {
  counter: CounterData;
  index: number;
  service: string;
  ticket: string;
  onBreak: boolean;
  breakInfo: any;
  timeRemaining: string;
  isBlinking: boolean;
  totalCounters: number;
}) {
  // Text sizes based on how many counters exist
  const counterNumSize =
    totalCounters <= 4 ? "text-3xl" : totalCounters <= 6 ? "text-2xl" : "text-xl";

  const ticketSize =
    totalCounters <= 4 ? "text-4xl" : totalCounters <= 6 ? "text-3xl" : "text-2xl";

  const serviceSize =
    totalCounters <= 4 ? "text-base" : totalCounters <= 6 ? "text-sm" : "text-xs";

  const breakTitleSize =
    totalCounters <= 4 ? "text-2xl" : totalCounters <= 6 ? "text-xl" : "text-lg";

  // Keep padding constant so zoom scales uniformly
  const outerPadding = "p-4";

  if (onBreak) {
    return (
      <div
        className={`relative flex h-full flex-col justify-between overflow-hidden rounded-xl border-2 border-orange-400 bg-gradient-to-br from-orange-100 via-orange-50 to-orange-100 shadow-xl ${outerPadding}`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(251,146,60,0.1)_1px,_transparent_1px)] bg-[length:20px_20px]" />

        <div className="relative z-10 flex h-full flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-white shadow-lg">
              <span className="text-xs font-bold uppercase tracking-wide">
                Counter
              </span>
              <span className={`${counterNumSize} font-black`}>{index + 1}</span>
            </div>
            <Coffee className="h-8 w-8 animate-coffee-blink text-orange-600" />
          </div>

          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-orange-300 bg-white/80 px-4 py-4 shadow-inner backdrop-blur-sm">
            <p className={`${breakTitleSize} font-black uppercase tracking-wider text-orange-600`}>
              On Break
            </p>
            {breakInfo?.breakReason && (
              <p className="mt-1 w-full truncate text-center text-sm font-bold uppercase text-orange-700">
                {breakInfo.breakReason}
              </p>
            )}
          </div>

          {timeRemaining && (
            <div className="flex items-center justify-center gap-2 rounded-lg border border-orange-300 bg-orange-200/70 px-4 py-2">
              <Clock className="h-5 w-5 text-orange-700" />
              <div className="flex items-baseline gap-2">
                <p className="text-xs font-bold uppercase text-orange-700">
                  Returns in
                </p>
                <p className="font-mono text-2xl font-black text-orange-900">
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
      className={`relative flex h-full flex-col justify-between overflow-hidden rounded-xl border-2 border-purple-400 bg-gradient-to-br from-purple-100 via-purple-50 to-indigo-50 shadow-xl ${outerPadding}`}
    >
      <div className="relative z-10 flex h-full flex-col justify-between">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-shrink-0 rounded-lg bg-gradient-to-br from-purple-600 to-indigo-600 px-4 py-2 shadow-lg">
            <div className="mb-1 leading-none text-xs font-bold uppercase tracking-wide text-purple-100">
              Counter
            </div>
            <div
              className={`text-center ${counterNumSize} font-black leading-none text-white`}
            >
              {index + 1}
            </div>
          </div>
          <div className="min-w-0 flex-1 rounded-lg border border-purple-300 bg-white/70 px-3 py-2">
            <div className="mb-1 leading-none text-xs font-bold uppercase tracking-wide text-purple-700">
              Service
            </div>
            <div className={`truncate ${serviceSize} font-bold text-purple-900`}>
              {service}
            </div>
          </div>
        </div>

        <div
          className={`mt-3 flex flex-col items-center justify-center rounded-xl border-2 px-4 py-5 shadow-inner transition-all duration-300 ${
            isBlinking
              ? "bg-purple-600 border-purple-700"
              : "bg-white/80 border-purple-300"
          }`}
        >
          <div
            className={`mb-2 text-sm font-bold uppercase tracking-wide transition-colors ${
              isBlinking ? "text-purple-100" : "text-purple-600"
            }`}
          >
            Now Serving
          </div>
          <div
            id={`prionumber-${index}`}
            className={`${ticketSize} font-black tracking-[0.2em] transition-all duration-300 ${
              isBlinking
                ? "scale-110 animate-ticket-blink text-white"
                : "text-purple-900"
            }`}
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
  const prevTicketsRef = useRef<Record<number, string>>({});
  const [blinkTickets, setBlinkTickets] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const newBlinks: Record<number, boolean> = {};
    let changed = false;

    counters.forEach((_, index) => {
      const current = displayData[index]?.ticket || "";
      const previous = prevTicketsRef.current[index] || "";
      if (current !== "" && current !== previous) {
        newBlinks[index] = true;
        changed = true;
      }
      prevTicketsRef.current[index] = current;
    });

    if (changed) {
      setBlinkTickets(newBlinks);
      const timer = setTimeout(() => setBlinkTickets({}), 5000);
      return () => clearTimeout(timer);
    }
  }, [displayData, counters]);

  const totalCounters = counters.length;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

      {/* Header */}
      <div className="flex-shrink-0 border-b-4 border-purple-400 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 shadow-2xl">
        <div className="flex items-center justify-between gap-6 px-6 py-3">
          <div className="flex-shrink-0">
            <Image
              src="/assets/img/OptiQueue.png"
              alt="Logo"
              width={50}
              height={50}
              className="rounded-lg bg-white shadow-lg"
            />
          </div>
          <div className="flex-1 text-center">
            <h1 className="text-3xl font-black leading-none tracking-tighter text-white drop-shadow-lg">
              OptiQueue
            </h1>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-purple-100">
              MANUEL S. ENVERGA UNIVERSITY FOUNDATION
            </p>
          </div>
          <div className="flex-shrink-0 rounded-xl border border-white/20 bg-white/10 px-4 py-1.5 backdrop-blur-sm">
            <span className="font-mono text-lg font-bold text-white">
              {currentTime}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 gap-4 overflow-hidden p-4">
        {/* Left Column */}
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

        {/* Right Column (Service Status Grid) */}
        <div className="h-full w-[60%] overflow-hidden">
          <div className="flex h-full flex-col overflow-hidden rounded-2xl border-4 border-purple-500 bg-white shadow-2xl">
            <div className="border-b-2 border-purple-100 bg-slate-50 px-4 py-2">
              <h2 className="text-center text-sm font-black uppercase tracking-[0.3em] text-purple-800">
                Service Status
              </h2>
            </div>

            <div className="flex-1 overflow-hidden bg-slate-50/50 p-4">
              <div
                className={`grid h-full w-full gap-4 auto-rows-fr ${
                  totalCounters <= 2
                    ? "grid-cols-1"
                    : totalCounters <= 8
                    ? "grid-cols-2" // 3–8 → 2 columns (2,2,1 / 2,2,2 / 2,2,2,1 / 2,2,2,2)
                    : "grid-cols-3" // 9+ → 3 columns (3,3,3,…)
                }`}
              >
                {counters.map((counter, index) => {
                  const service = displayData[index]?.service || "—";
                  const ticket = displayData[index]?.ticket || "";
                  const onBreak =
                    isCounterOnBreak?.(counter.CountersID) || false;
                  const breakInfo =
                    getCounterBreakInfo?.(counter.CountersID) || null;
                  const timeRemaining =
                    getBreakTimeRemaining?.(counter.CountersID) || "";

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
                      isBlinking={!!blinkTickets[index]}
                      totalCounters={totalCounters}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer variant="purple" />

      <style jsx global>{`
        @keyframes ticket-blink {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.3;
          }
        }
        .animate-ticket-blink {
          animation: ticket-blink 0.6s ease-in-out infinite;
        }

        @keyframes coffee-blink {
          0%,
          100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.1);
            opacity: 0.4;
          }
        }
        .animate-coffee-blink {
          animation: coffee-blink 1.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
