"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { CloudSun, Calendar } from "lucide-react";

interface HeaderProps {
  currentTime: string;
  variant?: "red" | "purple" | "glass";
  weather?: {
    temperature: number;
    locationName: string;
    loading: boolean;
    error: boolean;
  };
}

export default function Header({ currentTime, variant = "red", weather }: HeaderProps) {
  const [dateString, setDateString] = useState<string>("");

  useEffect(() => {
    // Update date on mount and when time changes (though date changes rarely)
    const updateDate = () => {
      const now = new Date();
      setDateString(
        now.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      );
    };
    updateDate();
  }, []); // Only runs on mount is enough usually, but to be safe we can run it periodically or rely on hydration. 
  // Actually, since this is a display that runs for days, we need to update the date.
  // The parent passes currentTime every second, so we can re-calculate date on every render or use useEffect.
  // Since date calculation is cheap, let's just do it in the render or useEffect dependent on currentTime.

  useEffect(() => {
     const now = new Date();
      setDateString(
        now.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      );
  }, [currentTime]);


  const gradients = {
    red: "from-red-950 via-red-900 to-red-950",
    purple: "from-slate-950 via-purple-950 to-slate-950",
    glass: "from-black/40 via-black/20 to-black/40 backdrop-blur-xl border-b border-white/10",
  };

  const borders = {
    red: "border-b-4 border-red-700",
    purple: "border-b-4 border-purple-600",
    glass: "border-b border-white/10",
  };

  const textColors = {
    red: "text-white",
    purple: "text-white",
    glass: "text-white",
  };

  return (
    <div
      className={`flex-shrink-0 ${borders[variant]} bg-gradient-to-r ${gradients[variant]} px-6 py-4 shadow-2xl z-50`}
    >
      <div className="flex items-center justify-between gap-6">
        {/* Logo Section */}
        <div className="flex items-center gap-5">
          <div className="relative h-16 w-16 drop-shadow-2xl filter">
            <Image
              src="/assets/img/OptiQueue.png"
              alt="Logo"
              fill
              className="object-contain drop-shadow-lg"
              priority
            />
          </div>
          <div className="hidden lg:block h-10 w-0.5 bg-white/10" />
          <div className="min-w-0 flex flex-col justify-center">
            <h1 className={`text-4xl font-black tracking-tight ${textColors[variant]} drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] leading-none`}>
              OptiQueue
            </h1>
            <p className={`text-xs font-bold ${textColors[variant]} opacity-70 tracking-[0.2em] uppercase mt-1`}>
              Manuel S. Enverga University Foundation
            </p>
          </div>
        </div>

        {/* Right Section: Weather & Time */}
        <div className="flex items-center gap-8">
          {/* Weather Widget */}
          {weather && !weather.loading && !weather.error && (
            <div className={`hidden md:flex flex-col items-end justify-center ${textColors[variant]}`}>
              <div className="flex items-center gap-2 mb-0.5">
                <CloudSun className="w-5 h-5 text-yellow-400 drop-shadow-lg" />
                <span className="text-2xl font-black tracking-tight drop-shadow-md">{weather.temperature}°C</span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-60 bg-white/10 px-2 py-0.5 rounded-full">
                {weather.locationName}
              </span>
            </div>
          )}

          {/* Vertical Divider */}
          <div className="hidden md:block h-12 w-px bg-gradient-to-b from-transparent via-white/20 to-transparent" />

          {/* Digital Clock & Date */}
          <div className={`flex flex-col items-end justify-center ${textColors[variant]}`}>
            {/* Time */}
            <div className="font-mono text-5xl font-black tracking-widest leading-none drop-shadow-[0_0_15px_rgba(255,255,255,0.3)] tabular-nums">
              {currentTime}
            </div>
            {/* Date */}
            <div className="flex items-center gap-2 mt-1 opacity-80">
              <Calendar className="w-3 h-3" />
              <span className="text-xs font-bold uppercase tracking-[0.15em] text-right">
                {dateString}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
