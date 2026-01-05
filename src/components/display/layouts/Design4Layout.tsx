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

interface Design4LayoutProps {
  counters: CounterData[];
  displayData: DisplayData;
  videos: Video[];
  currentVideoIndex: number;
  departmentTickets: DepartmentTickets;
  currentTime: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  audioRef: RefObject<HTMLAudioElement | null>;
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
}: Design4LayoutProps) {
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#f5f5f5]">
      <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

      <Header currentTime={currentTime} variant="red" />

      <div className="flex flex-1 px-3 py-2 gap-3 overflow-hidden">
        {/* Left: video + waiting */}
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

        {/* Right: Teller / Ticket table – proportional rows */}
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
                            className="text-4xl font-extrabold tracking-[0.18em] text-[#333333]"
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

      <Footer variant="slate" />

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
