// hooks/useCounterBreaks.ts
import { useEffect, useState } from "react";

type CounterBreak = {
  CountersID: number;
  Name: string;
  breakStartTime: Date;
  breakEndTime: Date;
  breakReason: string;
};

export function useCounterBreaks() {
  const [counterBreaks, setCounterBreaks] = useState<CounterBreak[]>([]);

  useEffect(() => {
    const fetchBreaks = async () => {
      try {
        const res = await fetch("/api/counters/break-status", {
          cache: "no-store",
        });
        const data = await res.json();

        if (data.status === "success") {
          setCounterBreaks(data.data || []);
        }
      } catch (err) {
        console.error("Failed to fetch break status:", err);
      }
    };

    fetchBreaks();
    const interval = setInterval(fetchBreaks, 2000);
    return () => clearInterval(interval);
  }, []);

  const isCounterOnBreak = (counterId: number): boolean => {
    return counterBreaks.some((b) => b.CountersID === counterId);
  };

  const getCounterBreakInfo = (counterId: number) => {
    return counterBreaks.find((b) => b.CountersID === counterId);
  };

  const getBreakTimeRemaining = (counterId: number): string => {
    const breakInfo = counterBreaks.find((b) => b.CountersID === counterId);
    if (!breakInfo?.breakEndTime) return "";

    const now = Date.now();
    const endTime = new Date(breakInfo.breakEndTime).getTime();
    const diff = endTime - now;

    if (diff <= 0) return "";

    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  return {
    counterBreaks,
    isCounterOnBreak,
    getCounterBreakInfo,
    getBreakTimeRemaining,
  };
}