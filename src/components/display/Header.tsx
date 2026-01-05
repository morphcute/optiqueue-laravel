"use client";

import Image from "next/image";

interface HeaderProps {
  currentTime: string;
  variant?: "red" | "purple";
}

export default function Header({ currentTime, variant = "red" }: HeaderProps) {
  const gradients = {
    red: "from-red-800 via-red-700 to-red-800",
    purple: "from-indigo-600 via-purple-600 to-pink-600",
  };

  const borders = {
    red: "border-red-900",
    purple: "border-purple-400",
  };

  return (
    <div
      className={`flex-shrink-0 border-b-2 ${borders[variant]} bg-gradient-to-r ${gradients[variant]} px-3 py-2 shadow-2xl`}
    >
      <div className="flex items-center justify-between gap-2">
        <Image
          src="/assets/img/OptiQueue.png"
          alt="Logo"
          width={60}
          height={30}
          priority
          className="object-contain"
        />
        <div className="min-w-0 flex-1 text-center">
          <h1 className="text-2xl md:text-3xl font-black tracking-wider text-white drop-shadow-lg">
            OptiQueue
          </h1>
          <p className="text-xs md:text-sm font-semibold text-white opacity-90">
            MANUEL S. ENVERGA UNIVERSITY FOUNDATION
          </p>
        </div>
        <div className="flex-shrink-0 font-mono text-sm md:text-lg font-bold text-white">
          {currentTime}
        </div>
      </div>
    </div>
  );
}
