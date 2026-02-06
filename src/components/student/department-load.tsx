"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { BarChart3, Users } from "lucide-react";

interface DepartmentLoad {
  id: number;
  name: string;
  count: number;
  level: "low" | "medium" | "high";
}

interface DepartmentLoadCardProps {
  deptLoads: DepartmentLoad[];
}

export function DepartmentLoadCard({ deptLoads }: DepartmentLoadCardProps) {
  if (deptLoads.length === 0) return null;

  return (
    <Card className="overflow-hidden border-indigo-100 bg-white/80 backdrop-blur-xl shadow-xl dark:border-indigo-900/20 dark:bg-slate-900/80 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
      <CardHeader className="border-b border-indigo-50/50 dark:border-indigo-900/10 bg-gradient-to-r from-indigo-50/50 to-blue-50/50 dark:from-indigo-950/20 dark:to-blue-950/20">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 shadow-sm">
            <BarChart3 className="h-4 w-4 text-white" />
          </div>
          <span className="bg-gradient-to-r from-indigo-700 to-blue-600 bg-clip-text text-transparent dark:from-indigo-300 dark:to-blue-300">
            Campus Load
          </span>
        </CardTitle>
        <CardDescription className="text-xs">Real-time queue status</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 p-3 sm:space-y-3 sm:p-5">
        {deptLoads.map((d, idx) => {
          const colors = {
            high: "bg-red-50 border-red-200 text-red-700 dark:bg-red-950/20 dark:border-red-900/30 dark:text-red-300",
            medium: "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/20 dark:border-amber-900/30 dark:text-amber-300",
            low: "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/20 dark:border-emerald-900/30 dark:text-emerald-300",
          };
          
          const progressColors = {
             high: "bg-red-500",
             medium: "bg-amber-500",
             low: "bg-emerald-500"
          };

          return (
            <div 
              key={d.id} 
              className={`group relative overflow-hidden rounded-lg border p-2 transition-all duration-300 hover:scale-[1.02] sm:rounded-xl sm:p-3 ${colors[d.level]}`}
              style={{ animationDelay: `${idx * 100}ms` }}
            >
              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className={`flex h-6 w-6 items-center justify-center rounded-full bg-white/50 backdrop-blur-sm dark:bg-black/20 sm:h-8 sm:w-8`}>
                    <Users className="h-3 w-3 opacity-80 sm:h-4 sm:w-4" />
                  </div>
                  <span className="line-clamp-1 text-xs font-bold sm:text-sm">{d.name}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-[10px] sm:text-xs">
                  <span className="rounded-full bg-white/70 px-1.5 py-0.5 font-bold uppercase tracking-wide backdrop-blur-sm dark:bg-black/20 sm:px-2">
                    {d.level}
                  </span>
                  <span className="font-mono font-medium opacity-80">{d.count} waiting</span>
                </div>
              </div>
              
              {/* Animated Progress Bar Background */}
              <div className="absolute bottom-0 left-0 h-0.5 w-full bg-black/5 dark:bg-white/5 sm:h-1">
                <div 
                  className={`h-full ${progressColors[d.level]} transition-all duration-1000 ease-out`} 
                  style={{ 
                    width: d.level === 'high' ? '85%' : d.level === 'medium' ? '50%' : '15%',
                    opacity: 0.5
                  }} 
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
