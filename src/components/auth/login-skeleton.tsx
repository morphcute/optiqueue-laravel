"use client";

import { useEffect, useState } from "react";

export function LoginSkeleton() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((oldProgress) => {
        if (oldProgress === 100) return 100;
        const diff = Math.random() * 10;
        return Math.min(oldProgress + diff, 100);
      });
    }, 200);

    return () => {
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl transition-all duration-500">
      {/* Background Ambience */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 rounded-full blur-[120px] animate-blob" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-600/20 rounded-full blur-[120px] animate-blob animation-delay-2000" />
        <div className="absolute top-[40%] left-[40%] w-[30%] h-[30%] bg-purple-600/10 rounded-full blur-[100px] animate-blob animation-delay-4000" />
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center gap-8 p-8">
        
        {/* Animated Logo Container */}
        <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-500 to-emerald-500 rounded-full blur-2xl opacity-40 animate-pulse" />
            <div className="relative h-24 w-24 rounded-2xl bg-gradient-to-br from-slate-900 to-black border border-white/10 flex items-center justify-center shadow-2xl">
                <svg
                  className="w-12 h-12 text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                  />
                </svg>
            </div>
             {/* Spinning Ring */}
            <div className="absolute -inset-4 rounded-full border-t-2 border-l-2 border-transparent border-t-blue-500 border-l-emerald-500 animate-spin opacity-70" />
        </div>

        {/* Text */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-white to-emerald-400 animate-shimmer bg-[length:200%_auto]">
            OptiQueue
          </h1>
          <p className="text-slate-400 text-sm font-medium tracking-wide animate-pulse">
            Initializing your workspace...
          </p>
        </div>

        {/* Progress Bar */}
        <div className="w-64 h-1.5 bg-slate-800/50 rounded-full overflow-hidden backdrop-blur-sm border border-white/5">
          <div 
            className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-300 ease-out shadow-[0_0_10px_rgba(59,130,246,0.5)]"
            style={{ width: `${progress}%` }}
          />
        </div>

      </div>
    </div>
  );
}
