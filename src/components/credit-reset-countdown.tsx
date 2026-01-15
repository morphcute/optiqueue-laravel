// ============================================
// FILE 4: src/components/credit-reset-countdown.tsx (NEW FILE)
// ============================================
"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { getTimeUntilManilaMidnight } from "@/utils/time";

export function CreditResetCountdown() {
  const [timeLeft, setTimeLeft] = useState({ 
    hours: 0, 
    minutes: 0, 
    seconds: 0 
  });

  useEffect(() => {
    const updateCountdown = () => {
      const time = getTimeUntilManilaMidnight();
      setTimeLeft(time);
    };

    // Initial update
    updateCountdown();

    // Update every second
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 px-4 py-2.5 text-white shadow-lg">
      <Clock className="h-4 w-4" />
      <div>
        <p className="text-[10px] font-medium opacity-90">Credits reset in</p>
        <p className="text-sm font-bold">
          {timeLeft.hours}h {timeLeft.minutes}m
        </p>
      </div>
    </div>
  );
}
