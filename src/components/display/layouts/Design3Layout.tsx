"use client";

import { RefObject, useState, useEffect, useRef } from "react";
import { Coffee, Clock } from "lucide-react";
import { CounterData, DisplayData, DepartmentTickets, Video } from "@/types/queue";
import Header from "../Header";
import Footer from "../Footer";
import VideoPlayer from "../VideoPlayer";
import WaitingTickets from "../WaitingTickets";

interface Design3LayoutProps {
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

export default function Design3Layout({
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
  lastCalledParams,
  weather,
  newsItems,
  newsEnabled,
}: Design3LayoutProps) {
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
        }, 5000);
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
      const timer = setTimeout(() => setBlinkTickets({}), 5000);
      return () => clearTimeout(timer);
    }
  }, [displayData, counters]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-gray-100">
      <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

      <Header currentTime={currentTime} variant="red" weather={weather} />

      <div className="flex flex-1 gap-3 overflow-hidden p-3">
        <div className="w-[35%] flex flex-col gap-3">
          <VideoPlayer
            videoRef={videoRef}
            videos={videos}
            currentVideoIndex={currentVideoIndex}
            variant="default"
          />

          <WaitingTickets departmentTickets={departmentTickets} variant="red" />
        </div>

        <div className="flex-1 min-w-0 overflow-hidden flex">
          <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border-2 border-red-900 bg-white shadow-xl">
            <div className="bg-gradient-to-r from-red-800 via-red-700 to-red-800 px-2 py-3 border-b-2 border-red-900">
              <div className="text-base sm:text-lg md:text-xl font-bold text-white text-center uppercase tracking-wide">
                Service Status
              </div>
            </div>

            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="bg-red-700 text-white grid grid-cols-3 gap-px text-sm sm:text-base md:text-lg font-bold uppercase">
                <div className="bg-red-700 px-3 py-3 text-center">Counter</div>
                <div className="bg-red-700 px-3 py-3 text-center">Service</div>
                <div className="bg-red-700 px-3 py-3 text-center">Queue #</div>
              </div>

              <div className="flex-1 overflow-y-auto bg-red-200">
                {counters.map((counter, index) => {
                  const service = displayData[index]?.service || "—";
                  const ticket = displayData[index]?.ticket || "—";
                  const onBreak = isCounterOnBreak?.(counter.CountersID);
                  const breakInfo = getCounterBreakInfo?.(counter.CountersID);
                  const timeRemaining = getBreakTimeRemaining?.(counter.CountersID);

                  if (onBreak) {
                    return (
                      <div
                        key={counter.CountersID}
                        className="grid grid-cols-3 gap-0 text-sm sm:text-base md:text-lg items-center bg-gradient-to-r from-orange-100 to-orange-200 border-b-2 border-orange-300 last:border-b-0"
                        style={{ minHeight: `${100 / counters.length}%` }}
                      >
                        {/* Counter Circle Column */}
                        <div className="flex items-center justify-center h-full">
                          <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-orange-500 to-orange-700 flex items-center justify-center shadow-lg">
                            <span className="text-white font-black text-lg sm:text-xl md:text-2xl">
                              {index + 1}
                            </span>
                          </div>
                        </div>

                        {/* Status Column (Aligned with Service Header) */}
                        <div className="flex flex-col items-center justify-center h-full px-2 text-center">
                          <div className="flex items-center gap-2">
                            <Coffee className="w-6 h-6 text-orange-600 animate-coffee-blink" />
                            <p className="text-xl md:text-2xl font-black text-orange-900 uppercase">
                              On Break
                            </p>
                          </div>
                          {breakInfo?.breakReason && (
                            <p className="text-sm font-semibold text-orange-700 italic">
                              {breakInfo.breakReason}
                            </p>
                          )}
                        </div>

                        {/* Time Column (Aligned with Queue # Header) */}
                        <div className="flex items-center justify-center h-full px-2">
                          {timeRemaining ? (
                            <div className="flex flex-col items-center gap-1">
                              <div className="flex items-center gap-1">
                                <Clock className="w-4 h-4 text-orange-700" />
                                <span className="text-xs font-bold text-orange-800 uppercase">Returns in</span>
                              </div>
                              <p className="text-lg font-black text-orange-900 font-mono">
                                {timeRemaining}
                              </p>
                            </div>
                          ) : (
                            <div className="text-orange-400 font-bold text-xl">—</div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={counter.CountersID}
                      className="grid grid-cols-3 gap-px text-sm sm:text-base md:text-lg items-center bg-white border-b border-red-200 last:border-b-0"
                      style={{ minHeight: `${100 / counters.length}%` }}
                    >
                      <div className="flex items-center justify-center h-full">
                        <div className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-red-700 to-red-900 flex items-center justify-center">
                          <span className="text-white font-black text-lg sm:text-xl md:text-2xl">
                            {index + 1}
                          </span>
                        </div>
                      </div>
                      <div className="text-center h-full flex items-center justify-center font-bold text-red-900 px-2">
                        {service}
                      </div>
                      <div className="flex items-center justify-center h-full">
                        {ticket !== "—" ? (
                          <div
                            id={`prionumber-${index}`}
                            className={`bg-gradient-to-r from-red-700 to-red-900 text-white px-4 py-2.5 rounded-lg font-black text-lg sm:text-xl md:text-2xl tracking-wider ${
                              blinkTickets[index] ? 'animate-ticket-blink shadow-lg shadow-red-500/50' : ''
                            }`}
                          >
                            {ticket}
                          </div>
                        ) : (
                          <div className="text-gray-400 font-bold text-xl">—</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer variant="red" newsItems={newsItems} newsEnabled={newsEnabled} />

      <style jsx global>{`
        @keyframes coffee-blink {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.3; transform: scale(1.1); }
        }
        .animate-coffee-blink { animation: coffee-blink 1.5s ease-in-out infinite; }

        @keyframes ticket-blink {
          0%, 100% { 
            opacity: 1; 
            transform: scale(1);
          }
          50% { 
            opacity: 1; 
            transform: scale(1.1);
            box-shadow: 0 0 20px rgba(220, 38, 38, 0.8);
          }
        }
        .animate-ticket-blink { animation: ticket-blink 1s ease-in-out infinite; }

        @keyframes pulse-custom {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.08); }
        }
        :global(.animate-pulse-custom) {
          animation: pulse-custom 0.6s ease-in-out 5;
        }
      `}</style>
    </div>
  );
}