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
}: {
  counter: CounterData;
  index: number;
  service: string;
  ticket: string;
  onBreak: boolean;
  breakInfo: any;
  timeRemaining: string;
  isBlinking: boolean;
}) {
  if (onBreak) {
    return (
      <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-xl border-2 border-orange-400 bg-gradient-to-br from-orange-100 via-orange-50 to-orange-100 p-3 shadow-xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(251,146,60,0.1)_1px,_transparent_1px)] bg-[length:20px_20px]" />
        
        <div className="relative z-10 flex h-full flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 bg-orange-500 text-white px-3 py-1.5 rounded-lg shadow-lg">
              <span className="text-[10px] font-bold uppercase tracking-wide">Counter</span>
              <span className="text-xl font-black">{index + 1}</span>
            </div>
            <Coffee className="w-7 h-7 text-orange-600 animate-coffee-blink" />
          </div>

          <div className="flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm rounded-xl py-2 px-3 border border-orange-300 shadow-inner">
            <p className="text-xl font-black text-orange-600 uppercase tracking-wider">
              On Break
            </p>
            {breakInfo?.breakReason && (
              <p className="text-[10px] font-bold text-orange-700 uppercase truncate w-full text-center">
                {breakInfo.breakReason}
              </p>
            )}
          </div>

          {timeRemaining && (
            <div className="flex items-center justify-center gap-2 bg-orange-200/70 rounded-lg py-1 px-3 border border-orange-300">
              <Clock className="w-4 h-4 text-orange-700" />
              <div className="flex items-baseline gap-2">
                <p className="text-[9px] text-orange-700 font-bold uppercase">Returns in</p>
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
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-xl border-2 border-purple-400 bg-gradient-to-br from-purple-100 via-purple-50 to-indigo-50 p-3 shadow-xl">
      <div className="relative z-10 flex h-full flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <div className="rounded-lg bg-gradient-to-br from-purple-600 to-indigo-600 px-3 py-1.5 shadow-lg flex-shrink-0">
            <div className="text-[9px] font-bold uppercase tracking-wide text-purple-100 leading-none mb-0.5">
              Counter
            </div>
            <div className="text-center text-xl font-black text-white leading-none">
              {index + 1}
            </div>
          </div>
          <div className="flex-1 rounded-lg border border-purple-300 bg-white/70 px-2 py-1 min-w-0">
            <div className="text-[9px] font-bold uppercase tracking-wide text-purple-700 leading-none mb-0.5">
              Service
            </div>
            <div className="text-xs font-bold text-purple-900 truncate">
              {service}
            </div>
          </div>
        </div>

        <div className={`flex flex-col items-center justify-center rounded-xl border-2 py-3 px-3 shadow-inner transition-all duration-300 ${
            isBlinking ? 'bg-purple-600 border-purple-700' : 'bg-white/80 border-purple-300'
          }`}>
          <div className={`text-[10px] font-bold uppercase tracking-wide mb-0.5 transition-colors ${
            isBlinking ? 'text-purple-100' : 'text-purple-600'
          }`}>
            Now Serving
          </div>
          <div
            id={`prionumber-${index}`}
            className={`text-2xl md:text-3xl font-black tracking-[0.2em] transition-all duration-300 ${
              isBlinking ? 'text-white scale-110 animate-ticket-blink' : 'text-purple-900'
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
              className="rounded-lg shadow-lg bg-white"
            />
          </div>
          <div className="flex-1 text-center">
            <h1 className="text-3xl font-black tracking-tighter text-white drop-shadow-lg leading-none">
              OptiQueue
            </h1>
            <p className="mt-1 text-[10px] font-semibold text-purple-100 uppercase tracking-widest">
              MANUEL S. ENVERGA UNIVERSITY FOUNDATION
            </p>
          </div>
          <div className="flex-shrink-0 rounded-xl bg-white/10 px-4 py-1.5 backdrop-blur-sm border border-white/20">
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

            <div className="flex-1 p-3 bg-slate-50/50 overflow-hidden">
              <div className="grid h-full w-full grid-cols-2 grid-rows-4 gap-3">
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
                      isBlinking={!!blinkTickets[index]}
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
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        .animate-ticket-blink {
          animation: ticket-blink 0.6s ease-in-out infinite;
        }

        @keyframes coffee-blink {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.4; }
        }
        .animate-coffee-blink {
          animation: coffee-blink 1.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}