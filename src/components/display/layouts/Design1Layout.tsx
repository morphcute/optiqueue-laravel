"use client";

import { RefObject, useState, useEffect, useRef } from "react";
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
  lastCalledParams?: {
    counterId: number;
    ticketNumber: string;
    timestamp: number;
  } | null;
  weather?: {
    temperature: number;
    locationName: string;
    loading: boolean;
    error: boolean;
  };
  newsItems?: string[];
  newsEnabled?: boolean;
}

function CounterCollageRed({
  counters,
  displayData,
  isCounterOnBreak,
  getCounterBreakInfo,
  getBreakTimeRemaining,
  lastCalledParams,
}: {
  counters: CounterData[];
  displayData: DisplayData;
  isCounterOnBreak?: (counterId: number) => boolean;
  getCounterBreakInfo?: (counterId: number) => any;
  getBreakTimeRemaining?: (counterId: number) => string;
  lastCalledParams?: {
    counterId: number;
    ticketNumber: string;
    timestamp: number;
  } | null;
}) {
  const prevTicketsRef = useRef<Record<number, string>>({});
  const [blinkTickets, setBlinkTickets] = useState<Record<number, boolean>>({});

  // 🚀 NEW: Handle instant blink trigger from lastCalledParams (includes recalls)
  useEffect(() => {
    if (lastCalledParams?.counterId) {
      const index = counters.findIndex(c => c.CountersID === lastCalledParams.counterId);
      if (index !== -1) {
        setBlinkTickets(prev => ({ ...prev, [index]: true }));
        const timer = setTimeout(() => {
          setBlinkTickets(prev => ({ ...prev, [index]: false }));
        }, 5500);
        return () => clearTimeout(timer);
      }
    }
  }, [lastCalledParams, counters]);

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
      const timer = setTimeout(() => setBlinkTickets({}), 5500);
      return () => clearTimeout(timer);
    }
  }, [displayData, counters]);

  const count = counters.length;
  const rowClass =
    count > 0
      ? `auto-rows-[minmax(${100 / count}%,1fr)]`
      : "auto-rows-[minmax(220px,1fr)]";

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="border-b border-border px-4 py-2 bg-white">
        <h2 className="text-center text-sm md:text-lg font-bold uppercase tracking-[0.25em] text-red-800">
          Service Status
        </h2>
      </div>

      <div className="flex-1 overflow-hidden p-3 bg-slate-50">
        <div className={`grid h-full w-full gap-3 grid-cols-1 ${rowClass}`}>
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
                  className="relative flex h-full items-center rounded-2xl border-2 border-orange-400 bg-gradient-to-br from-orange-50 to-orange-100 px-5 py-2 shadow-sm"
                >
                  {/* Left: Counter Number */}
                  <div className="flex flex-col items-center justify-center min-w-[70px]">
                    <span className="text-[10px] font-bold uppercase text-orange-700">Counter</span>
                    <span className="mt-1 inline-flex h-12 w-12 items-center justify-center rounded-full bg-orange-500 text-xl font-bold text-white shadow-md">
                      {index + 1}
                    </span>
                  </div>

                  {/* Center: Break Information (Centered) */}
                  <div className="flex-1 flex flex-col items-center justify-center text-center">
                    <div className="flex items-center gap-4">
                      <Coffee className="w-8 h-8 text-orange-600 animate-coffee-blink" />
                      <div>
                        <p className="text-xl md:text-3xl font-black text-orange-900 uppercase leading-none">
                          On Break
                        </p>
                        {breakInfo?.breakReason && (
                          <p className="text-sm font-bold text-orange-700 mt-1 uppercase tracking-wide">
                            {breakInfo.breakReason}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Time Remaining */}
                  {timeRemaining ? (
                    <div className="flex items-center gap-3 bg-orange-600 text-white rounded-xl px-5 py-2 shadow-md min-w-[140px] justify-center">
                      <Clock className="w-6 h-6" />
                      <div className="text-center">
                        <p className="text-[10px] uppercase font-bold opacity-80 leading-none mb-1">Returns in</p>
                        <p className="text-2xl font-black font-mono leading-none">{timeRemaining}</p>
                      </div>
                    </div>
                  ) : (
                    // Spacer to keep center content centered if no time is provided
                    <div className="min-w-[140px]" />
                  )}
                </div>
              );
            }

            return (
              <div key={counter.CountersID} className="flex h-full items-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-2 shadow-sm">
                <div className="flex flex-col items-center justify-center min-w-[70px]">
                  <span className="text-[10px] font-bold uppercase text-slate-500">Counter</span>
                  <span className="mt-1 inline-flex h-14 w-14 items-center justify-center rounded-full bg-red-800 text-2xl font-black text-white shadow-md">{index + 1}</span>
                </div>

                <div className="flex-1 flex gap-6 items-center h-full">
                  <div className="flex-1 h-full py-1">
                    <div
                      id={`prionumber-${index}`}
                      className={`flex h-full items-center justify-center rounded-xl text-4xl md:text-6xl font-black tracking-widest shadow-md transition-all duration-300 ${
                        ticket 
                          ? "bg-gradient-to-r from-red-700 to-red-800 text-white" 
                          : "bg-slate-100 text-slate-300 shadow-none"
                      } ${blinkTickets[index] ? 'animate-ticket-slow' : ''}`}
                    >
                      {ticket || "—"}
                    </div>
                  </div>

                  <div className="w-[40%] min-w-[200px] h-full py-1">
                    <div className="flex h-full items-center w-full rounded-xl border border-slate-200 bg-slate-50 px-4">
                      <p className="truncate text-base md:text-xl font-bold text-slate-800 uppercase w-full text-center">
                        {service}
                      </p>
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

export default function Design1Layout(props: Design1LayoutProps) {
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-black antialiased">
      <audio ref={props.audioRef} src="/sounds/callin.mp3" preload="auto" />
      <Header currentTime={props.currentTime} variant="red" weather={props.weather} />

      <div className="flex flex-1 gap-3 overflow-hidden p-2">
        <div className="flex w-1/3 flex-col gap-3 overflow-hidden">
          <VideoPlayer videoRef={props.videoRef} videos={props.videos} currentVideoIndex={props.currentVideoIndex} variant="default" />
          <WaitingTickets departmentTickets={props.departmentTickets} variant="red" />
        </div>

        <div className="w-2/3 overflow-hidden h-full">
          <CounterCollageRed
            counters={props.counters}
            displayData={props.displayData}
            isCounterOnBreak={props.isCounterOnBreak}
            getCounterBreakInfo={props.getCounterBreakInfo}
            getBreakTimeRemaining={props.getBreakTimeRemaining}
            lastCalledParams={props.lastCalledParams}
          />
        </div>
      </div>

      <Footer variant="red" newsItems={props.newsItems} newsEnabled={props.newsEnabled} />

      <style jsx global>{`
        @keyframes coffee-blink {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.3; transform: scale(1.1); }
        }
        .animate-coffee-blink { animation: coffee-blink 1.5s ease-in-out infinite; }

        @keyframes ticket-slow {
          0%, 100% { 
            opacity: 1; 
            text-shadow: 0 0 0px rgba(255, 255, 255, 0);
            transform: scale(1);
          }
          50% { 
            opacity: 1; 
            text-shadow: 0 0 20px rgba(255, 255, 255, 0.8), 0 0 40px rgba(255, 0, 0, 0.5);
            transform: scale(1.05);
          }
        }
        .animate-ticket-slow { animation: ticket-slow 1s ease-in-out 5; }
      `}</style>
    </div>
  );
}
