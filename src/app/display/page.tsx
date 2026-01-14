// app/display/page.tsx
"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";

export default function DisplayWelcome() {
  const router = useRouter();

  const handleStart = () => {
    router.push("/display/queue");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center px-4">
      <div className="w-full max-w-4xl rounded-3xl border border-white/10 bg-slate-900/80 shadow-2xl backdrop-blur-xl p-6 sm:p-10 lg:p-12">
        {/* Banner */}
        <div className="flex justify-center mb-6 sm:mb-8">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-red-800/60 shadow-lg">
            <Image
              src="/assets/img/enverga-banner.png"
              alt="Manuel S. Enverga University Foundation - Candelaria Inc."
              width={1200}
              height={300}
              className="w-full h-auto object-cover"
              priority
            />
          </div>
        </div>

        {/* Text */}
        <div className="text-center space-y-2 sm:space-y-3 mb-8">
          <p className="text-xs sm:text-sm tracking-[0.35em] uppercase text-red-400">
            OptiQueue Display
          </p>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white">
            Welcome to the Queue Display
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
            Click the button below to start video playback and voice announcements
            for the live queue.
          </p>
        </div>

        {/* Button */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={handleStart}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-red-600 to-red-500 px-8 py-3 text-sm sm:text-base font-semibold text-white shadow-lg shadow-red-900/40 hover:from-red-500 hover:to-red-400 transition-all"
          >
            Start Display
          </button>

          <p className="text-[11px] sm:text-xs text-slate-400 max-w-xs text-center">
            For best results, keep this tab open in full screen while the display
            is running.
          </p>
        </div>
      </div>
    </div>
  );
}
