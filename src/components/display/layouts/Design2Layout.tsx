"use client";

import { RefObject, useState, useEffect, useRef } from "react";
import { Coffee, Clock, CloudSun } from "lucide-react";
import {
  CounterData,
  DisplayData,
  DepartmentTickets,
  Video,
} from "@/types/queue";
import Footer from "../Footer";
import VideoPlayer from "../VideoPlayer";
import WaitingTickets from "../WaitingTickets";

type DisplayBranding = {
  logoUrl?: string | null;
  kioskBannerUrl?: string | null;
  title?: string;
  ticketHeaderLine1?: string;
  ticketHeaderLine2?: string;
};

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
  const counterNumSize =
    totalCounters <= 4 ? "text-2xl" : totalCounters <= 6 ? "text-xl" : "text-lg";

  const ticketSize =
    totalCounters <= 4 ? "text-3xl" : totalCounters <= 6 ? "text-2xl" : "text-xl";

  const serviceSize =
    totalCounters <= 4 ? "text-sm" : totalCounters <= 6 ? "text-xs" : "text-[11px]";

  const breakTitleSize =
    totalCounters <= 4 ? "text-xl" : totalCounters <= 6 ? "text-lg" : "text-base";

  const outerPadding = "p-3";

  if (onBreak) {
    return (
      <div
        className={`relative flex h-full flex-col justify-between overflow-hidden rounded-xl border-2 border-orange-400 bg-gradient-to-br from-orange-100 via-orange-50 to-orange-100 shadow-xl ${outerPadding}`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(251,146,60,0.08)_1px,_transparent_1px)] bg-[length:18px_18px]" />

        <div className="relative z-10 flex h-full flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 rounded-lg bg-orange-500 px-3 py-1.5 text-white shadow-md">
              <span className="text-[11px] font-bold uppercase tracking-wide">
                Counter
              </span>
              <span className={`${counterNumSize} font-black`}>{index + 1}</span>
            </div>
            <Coffee className="h-6 w-6 animate-coffee-blink text-orange-600" />
          </div>

          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-orange-300 bg-white/85 px-3 py-3 shadow-inner backdrop-blur-sm">
            <p className={`${breakTitleSize} font-black uppercase tracking-wider text-orange-600`}>
              On Break
            </p>
            {breakInfo?.breakReason && (
              <p className="mt-1 w-full truncate text-center text-xs font-semibold uppercase text-orange-700">
                {breakInfo.breakReason}
              </p>
            )}
          </div>

          {timeRemaining && (
            <div className="flex items-center justify-center gap-2 rounded-lg border border-orange-300 bg-orange-200/80 px-3 py-1.5">
              <Clock className="h-4 w-4 text-orange-700" />
              <div className="flex items-baseline gap-1.5">
                <p className="text-[11px] font-bold uppercase text-orange-700">
                  Returns in
                </p>
                <p className="font-mono text-lg font-black text-orange-900">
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
      <div className="relative z-10 flex h-full flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex-shrink-0 rounded-lg bg-gradient-to-br from-purple-600 to-indigo-600 px-3 py-1.5 shadow-md">
            <div className="mb-0.5 leading-none text-[11px] font-bold uppercase tracking-wide text-purple-100">
              Counter
            </div>
            <div
              className={`text-center ${counterNumSize} font-black leading-none text-white`}
            >
              {index + 1}
            </div>
          </div>
          <div className="min-w-0 flex-1 rounded-lg border border-purple-300 bg-white/75 px-3 py-1.5">
            <div className="mb-0.5 leading-none text-[11px] font-bold uppercase tracking-wide text-purple-700">
              Service
            </div>
            <div className={`truncate ${serviceSize} font-bold text-purple-900`}>
              {service}
            </div>
          </div>
        </div>

        <div
          className={`flex flex-1 flex-col items-center justify-center rounded-xl border-2 px-3 py-3 shadow-inner transition-all duration-300 ${
            isBlinking
              ? "bg-purple-600 border-purple-700"
              : "bg-white/85 border-purple-300"
          }`}
        >
          <div
            className={`mb-1 text-xs font-bold uppercase tracking-wide transition-colors ${
              isBlinking ? "text-purple-100" : "text-purple-600"
            }`}
          >
            Now Serving
          </div>
          <div
            id={`prionumber-${index}`}
            className={`${ticketSize} font-black tracking-[0.18em] transition-all duration-300 ${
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
  lastCalledParams,
  weather,
  newsItems,
  newsEnabled,
}: Design2LayoutProps) {
  const prevTicketsRef = useRef<Record<number, string>>({});
  const [blinkTickets, setBlinkTickets] = useState<Record<number, boolean>>({});
  const [branding, setBranding] = useState<DisplayBranding | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/settings/login");
        if (!res.ok) return;
        const data = (await res.json()) as DisplayBranding;
        if (!cancelled) setBranding(data);
      } catch {
        return;
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const logoSrc =
    branding?.logoUrl?.trim() ||
    branding?.kioskBannerUrl?.trim() ||
    "/assets/img/OptiQueue.png";
  const appTitle = branding?.title?.trim() || "OptiQueue";
  const headerLine1 = branding?.ticketHeaderLine1 || "MANUEL S. ENVERGA UNIVERSITY";
  const headerLine2 = branding?.ticketHeaderLine2 || "FOUNDATION - CANDELARIA INC.";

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

  const totalCounters = counters.length;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

      {/* Header */}
      <div className="flex-shrink-0 border-b-4 border-purple-400 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 shadow-2xl">
        <div className="flex items-center justify-between gap-6 px-6 py-3">
          <div className="flex-shrink-0">
            <img
              src={logoSrc}
              alt="Logo"
              className="h-[50px] w-[50px] rounded-lg bg-white shadow-lg object-contain"
            />
          </div>
          <div className="flex-1 text-center">
            <h1 className="text-3xl font-black leading-none tracking-tighter text-white drop-shadow-lg">
              {appTitle}
            </h1>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-purple-100">
              {headerLine1}
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-purple-100/80">
              {headerLine2}
            </p>
          </div>
          
          {/* Weather Display */}
          {weather && !weather.error && (
            <div className="hidden md:flex flex-shrink-0 items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-1.5 backdrop-blur-sm">
              {weather.loading ? (
                <div className="h-6 w-16 animate-pulse rounded bg-white/20" />
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <CloudSun className="h-5 w-5 text-yellow-300" />
                    <span className="font-mono text-xl font-bold text-white">
                      {Math.round(weather.temperature)}°C
                    </span>
                  </div>
                  <div className="h-4 w-px bg-white/20" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-purple-100">
                    {weather.locationName}
                  </span>
                </>
              )}
            </div>
          )}

          <div className="flex-shrink-0 rounded-xl border border-white/20 bg-white/10 px-4 py-1.5 backdrop-blur-sm">
            <span className="font-mono text-lg font-bold text-white">
              {currentTime}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 gap-4 overflow-hidden p-4">
        {/* Left Column */}
        <div className="flex w-[40%] flex-col gap-4">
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
        <div className="flex w-[60%] flex-col overflow-hidden">
          <div className="flex h-full flex-col overflow-hidden rounded-2xl border-4 border-purple-500 bg-white shadow-2xl">
            <div className="border-b-2 border-purple-100 bg-slate-50 px-4 py-2">
              <h2 className="text-center text-sm font-black uppercase tracking-[0.3em] text-purple-800">
                Service Status
              </h2>
            </div>

            <div className="flex-1 bg-slate-50/50 p-4">
  <div
    className={`grid h-full w-full gap-3 ${
      totalCounters <= 2
        ? "grid-cols-1 auto-rows-fr"
        : totalCounters <= 4
        ? "grid-cols-2 auto-rows-fr"      // 3–4 → 2 columns, rows stretch
        : totalCounters <= 6
        ? "grid-cols-2 auto-rows-fr"      // 5–6 → 2 columns, rows stretch (2–2–1 or 2–2–2)
        : totalCounters <= 8
        ? "grid-cols-2 grid-rows-4"       // 7–8 → fixed 4 rows, 2–2–2–1 / 2–2–2–2
        : "grid-cols-3 auto-rows-fr"      // 9+ → 3 columns
    }`}
  >
    {counters.map((counter, index) => {
      const service = displayData[index]?.service || "—";
      const ticket = displayData[index]?.ticket || "";
      const onBreak = isCounterOnBreak?.(counter.CountersID) || false;
      const breakInfo = getCounterBreakInfo?.(counter.CountersID) || null;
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

      <Footer variant="purple" newsItems={newsItems} newsEnabled={newsEnabled} />

      <style jsx global>{`
        @keyframes ticket-blink {
          0%,
          100% {
            opacity: 1;
            transform: scale(1.1);
            text-shadow: 0 0 0px rgba(255, 255, 255, 0);
          }
          50% {
            opacity: 1;
            transform: scale(1.15);
            text-shadow: 0 0 30px rgba(255, 255, 255, 0.9);
          }
        }
        .animate-ticket-blink {
          animation: ticket-blink 0.8s ease-in-out infinite;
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
