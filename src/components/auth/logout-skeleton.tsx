"use client";

import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";

export function LogoutSkeleton() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-xl transition-all duration-500">
       {/* Background Ambience - Darker/Cooler for Logout */}
       <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] bg-indigo-900/20 rounded-full blur-[120px] animate-blob" />
        <div className="absolute bottom-[-20%] left-[-10%] w-[50%] h-[50%] bg-slate-800/30 rounded-full blur-[120px] animate-blob animation-delay-2000" />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-6">
        
        {/* Animated Icon */}
        <div className="relative group">
           <div className="absolute inset-0 bg-blue-500/30 rounded-full blur-xl animate-pulse" />
           <div className="relative h-20 w-20 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center shadow-2xl">
              <LogOut className="w-8 h-8 text-blue-400 group-hover:scale-110 transition-transform duration-500" />
           </div>
           {/* Ripple Effect */}
           <div className="absolute inset-0 rounded-full border border-blue-500/30 animate-ping opacity-20" />
        </div>

        {/* Text */}
        <div className="text-center space-y-3">
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Signing out...
          </h2>
          <p className="text-slate-400 text-sm">
            Thank you for using OptiQueue. See you soon!
          </p>
        </div>

        {/* Loading Dots */}
        <div className="flex gap-2 mt-4">
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: "0s" }} />
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: "0.15s" }} />
          <div className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: "0.3s" }} />
        </div>

      </div>
    </div>
  );
}
