"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { TrendingUp, MapPin, Activity } from "lucide-react";

interface QueueInsightsProps {
  insights: {
    weeklyTickets: number;
    favoriteLocation: string;
  };
}

export function QueueInsights({ insights }: QueueInsightsProps) {
  return (
    <Card className="overflow-hidden border-indigo-100 bg-white/80 backdrop-blur-xl shadow-xl dark:border-indigo-900/20 dark:bg-slate-900/80 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
      <CardHeader className="border-b border-indigo-50/50 dark:border-indigo-900/10 bg-gradient-to-r from-purple-50/50 to-pink-50/50 dark:from-purple-950/20 dark:to-pink-950/20">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-pink-600 shadow-sm">
            <TrendingUp className="h-4 w-4 text-white" />
          </div>
          <span className="bg-gradient-to-r from-purple-700 to-pink-600 bg-clip-text text-transparent dark:from-purple-300 dark:to-pink-300">
            Weekly Insights
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 p-3 sm:space-y-4 sm:p-5">
        <div className="group relative overflow-hidden rounded-lg bg-gradient-to-br from-blue-50 to-indigo-50 p-3 transition-all duration-300 hover:scale-[1.02] dark:from-blue-950/30 dark:to-indigo-950/30 sm:rounded-xl sm:p-4">
          <div className="absolute -mr-4 -mt-4 right-0 top-0 h-16 w-16 rounded-full bg-blue-500/10 blur-xl transition-all duration-500 group-hover:bg-blue-500/20 sm:h-24 sm:w-24 sm:blur-2xl" />
          <div className="relative">
            <div className="mb-0.5 flex items-center gap-2 sm:mb-2">
              <Activity className="h-3 w-3 text-blue-600 dark:text-blue-400 sm:h-3.5 sm:w-3.5" />
              <p className="text-[9px] font-bold uppercase tracking-wide text-blue-600 dark:text-blue-400 sm:text-[10px]">
                Activity
              </p>
            </div>
            <p className="mt-0.5 text-2xl font-black text-slate-900 dark:text-slate-50 sm:mt-1 sm:text-3xl">
              {insights.weeklyTickets}
            </p>
            <p className="mt-0.5 text-[9px] font-medium text-slate-600 dark:text-slate-400 sm:mt-1 sm:text-xs">
              queues joined this week
            </p>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-lg bg-gradient-to-br from-purple-50 to-pink-50 p-3 transition-all duration-300 hover:scale-[1.02] dark:from-purple-950/30 dark:to-pink-950/30 sm:rounded-xl sm:p-4">
          <div className="absolute -mr-4 -mt-4 right-0 top-0 h-16 w-16 rounded-full bg-purple-500/10 blur-xl transition-all duration-500 group-hover:bg-purple-500/20 sm:h-24 sm:w-24 sm:blur-2xl" />
          <div className="relative">
            <div className="mb-0.5 flex items-center gap-2 sm:mb-2">
              <MapPin className="h-3 w-3 text-purple-600 dark:text-purple-400 sm:h-3.5 sm:w-3.5" />
              <p className="text-[9px] font-bold uppercase tracking-wide text-purple-600 dark:text-purple-400 sm:text-[10px]">
                Top Location
              </p>
            </div>
            <p className="mt-0.5 line-clamp-1 text-base font-bold text-slate-900 dark:text-slate-50 sm:mt-1 sm:text-lg">
              {insights.favoriteLocation}
            </p>
            <p className="mt-0.5 text-[9px] font-medium text-slate-600 dark:text-slate-400 sm:mt-1 sm:text-xs">
              most visited department
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
