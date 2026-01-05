"use client";

import { RefObject } from "react";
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
}: Design3LayoutProps) {
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-gray-100">
      <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

      <Header currentTime={currentTime} variant="red" />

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
                            className="bg-gradient-to-r from-red-700 to-red-900 text-white px-4 py-2.5 rounded-lg font-black text-lg sm:text-xl md:text-2xl tracking-wider"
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
