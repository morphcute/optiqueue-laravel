"use client";

import Image from "next/image";

interface HeaderProps {
  currentTime: string;
  variant?: "red" | "purple" | "glass";
}

export default function Header({ currentTime, variant = "red" }: HeaderProps) {
  const gradients = {
    red: "from-red-800 via-red-700 to-red-800",
    purple: "from-indigo-600 via-purple-600 to-pink-600",
    glass: "from-white/10 via-white/5 to-white/10 backdrop-blur-xl border-b border-white/10",
  };

  const borders = {
    red: "border-b-2 border-red-900",
    purple: "border-b-2 border-purple-400",
    glass: "border-b border-white/10",
  };

  const textColors = {
    red: "text-white",
    purple: "text-white",
    glass: "text-white",
  };

  return (
    <div
      className={`flex-shrink-0 ${borders[variant]} bg-gradient-to-r ${gradients[variant]} px-4 py-3 shadow-2xl z-50`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative h-12 w-24">
            <Image
              src="/assets/img/OptiQueue.png"
              alt="Logo"
              fill
              className="object-contain drop-shadow-lg"
              priority
            />
          </div>
          <div className="hidden md:block h-8 w-px bg-white/20" />
          <div className="min-w-0">
            <h1 className={`text-3xl md:text-4xl font-black tracking-wider ${textColors[variant]} drop-shadow-lg leading-none`}>
              OptiQueue
            </h1>
            <p className={`text-xs md:text-sm font-bold ${textColors[variant]} opacity-80 tracking-widest uppercase`}>
              Manuel S. Enverga University Foundation
            </p>
          </div>
        </div>
        <div className={`flex-shrink-0 font-mono text-xl md:text-3xl font-black ${textColors[variant]} tracking-widest drop-shadow-md`}>
          {currentTime}
        </div>
      </div>
    </div>
  );
}
