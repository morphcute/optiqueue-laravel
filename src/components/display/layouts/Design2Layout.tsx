"use client";

import { RefObject } from "react";
import Image from "next/image";
import {
  CounterData,
  DisplayData,
  DepartmentTickets,
  Video,
} from "@/types/queue";
import Footer from "../Footer";
import VideoPlayer from "../VideoPlayer";
import WaitingTickets from "../WaitingTickets";
import CounterCard from "../CounterCard";

interface Design2LayoutProps {
  counters: CounterData[];
  displayData: DisplayData;
  videos: Video[];
  currentVideoIndex: number;
  departmentTickets: DepartmentTickets;
  currentTime: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  audioRef: RefObject<HTMLAudioElement | null>;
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
}: Design2LayoutProps) {
  // number of visual rows in the 2‑column grid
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

                  return (
                    <CounterCard
                      key={counter.CountersID}
                      counter={counter}
                      index={index}
                      service={service}
                      ticket={ticket}
                      variant="purple"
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
