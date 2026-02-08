// src/components/display/layouts/Design4Layout.tsx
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

interface Design4LayoutProps {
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

export default function Design4Layout({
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
}: Design4LayoutProps) {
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
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#f5f5f5]">
      <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

      <Header currentTime={currentTime} variant="red" weather={weather} />

      <div className="flex flex-1 px-3 py-2 gap-3 overflow-hidden">
        <div className="flex w-[45%] flex-col gap-3">
          <VideoPlayer
            videoRef={videoRef}
            videos={videos}
            currentVideoIndex={currentVideoIndex}
            variant="maroon"
          />

          <WaitingTickets
            departmentTickets={departmentTickets}
            variant="maroon"
          />
        </div>

        <div className="flex w-[55%] items-stretch">
          <div className="flex-1 flex flex-col rounded-[12px] border-[8px] border-[#800000] bg-white overflow-hidden">
            <div className="flex bg-[#800000] text-white">
              <div className="w-1/2 border-r border-white/20 px-6 py-5 text-center">
                <span className="text-3xl font-extrabold tracking-wide">
                  TELLER
                </span>
              </div>
              <div className="w-1/2 px-6 py-5 text-center">
                <span className="text-3xl font-extrabold tracking-wide">
                  TICKET NO.
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#f4f4f4]">
              <table className="w-full h-full border-collapse">
                <tbody>
                  {counters.map((counter, index) => {
                    const ticket = displayData[index]?.ticket || "—";
                    const onBreak = isCounterOnBreak?.(counter.CountersID);
                    const breakInfo = getCounterBreakInfo?.(counter.CountersID);
                    const timeRemaining = getBreakTimeRemaining?.(counter.CountersID);

                    if (onBreak) {
                      return (
                        <tr
                          key={counter.CountersID}
                          className="border-b border-[#e1e1e1] last:border-b-0 bg-gradient-to-r from-orange-100 to-orange-200"
                          style={{
                            height:
                              counters.length > 0
                                ? `${100 / counters.length}%`
                                : undefined,
                          }}
                        >
                          <td className="w-1/2 px-6 py-6 text-center align-middle">
                            <div className="flex items-center justify-center gap-2">
                              <div className="w-12 h-12 rounded-full bg-orange-500 flex items-center justify-center">
                                <span className="text-2xl font-bold text-white">
                                  {index + 1}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="w-1/2 px-6 py-6 align-middle">
                            <div className="flex flex-col items-center justify-center gap-2">
                              <div className="flex items-center gap-2">
                                <Coffee className="w-6 h-6 text-orange-600 animate-coffee-blink" />
                                <span className="text-2xl font-black text-orange-900 uppercase">
                                  On Break
                                </span>
                              </div>
                              {breakInfo?.breakReason && (
                                <span className="text-sm font-semibold text-orange-700">
                                  {breakInfo.breakReason}
                                </span>
                              )}
                              {timeRemaining && (
                                <div className="flex items-center gap-2 mt-1 bg-orange-300/50 px-3 py-1 rounded-lg">
                                  <Clock className="w-4 h-4 text-orange-700" />
                                  <span className="text-sm font-bold text-orange-800 font-mono">
                                    {timeRemaining}
                                  </span>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    }

                    return (
                      <tr
                        key={counter.CountersID}
                        className="border-b border-[#e1e1e1] last:border-b-0"
                        style={{
                          height:
                            counters.length > 0
                              ? `${100 / counters.length}%`
                              : undefined,
                        }}
                      >
                        <td className="w-1/2 bg-[#f8f8f8] px-6 py-6 text-center align-middle">
                          <span className="text-4xl font-bold text-[#333333]">
                            {index + 1}
                          </span>
                        </td>
                        <td className="w-1/2 bg-[#f8f8f8] px-6 py-6 text-center align-middle">
                          <span
                            id={`prionumber-${index}`}
                            className={`text-4xl font-extrabold tracking-[0.18em] transition-all duration-300 ${
                              blinkTickets[index]
                                ? "animate-ticket-blink text-[#800000]"
                                : "text-[#333333]"
                            }`}
                          >
                            {ticket}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <Footer variant="slate" newsItems={newsItems} newsEnabled={newsEnabled} />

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
            text-shadow: none;
          }
          50% { 
            opacity: 1; 
            transform: scale(1.1);
            text-shadow: 2px 2px 0px rgba(128, 0, 0, 0.2);
          }
        }
        .animate-ticket-blink { animation: ticket-blink 1s ease-in-out infinite; }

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