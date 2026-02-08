// app/(admin)/dashboard/page.tsx - COMPACT & FIXED COLORS

import {
  BarChart3,
  CheckCircle2,
  ListChecks,
  XCircle,
  TrendingUp,
  Clock,
  Users,
  Calendar,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Building2,
} from "lucide-react";
import { fetchDashboardStats } from "@/lib/api";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = 'force-dynamic';
export const revalidate = 0;

// Format time in Manila timezone
function formatTime(date: Date) {
  return date.toLocaleTimeString("en-US", {
    timeZone: "Asia/Manila",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}

// Format date in Manila timezone
function formatLongDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

// Format short date in Manila timezone
function formatShortDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

async function getUserDepartment() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return null;
    }

    const user = await prisma.user.findFirst({
      where: { Email: session.user.email },
      select: {
        UserID: true,
        Name: true,
        AssignedCounterID: true,
      },
    });

    if (!user?.AssignedCounterID) {
      return null;
    }

    const counter = await prisma.counter.findUnique({
      where: { CountersID: user.AssignedCounterID },
      select: {
        AssignedService: true,
        AssignedService1: true,
        AssignedService2: true,
        AssignedService3: true,
        AssignedService4: true,
      },
    });

    if (!counter) {
      return null;
    }

    const serviceId = counter.AssignedService || 
                      counter.AssignedService1 || 
                      counter.AssignedService2 || 
                      counter.AssignedService3 || 
                      counter.AssignedService4;

    if (!serviceId) {
      return null;
    }

    const service = await prisma.service.findUnique({
      where: { ServiceID: serviceId },
      select: {
        departmentId: true,
        department: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!service?.departmentId) {
      return null;
    }

    return {
      userId: user.UserID,
      userName: user.Name,
      departmentId: service.departmentId,
      departmentName: service.department?.name || "Unknown Department",
    };
  } catch (error) {
    console.error("Error getting user department:", error);
    return null;
  }
}

export default async function DashboardPage() {
  const userDept = await getUserDepartment();
  const stats = await fetchDashboardStats(userDept?.departmentId);
  
  const now = new Date();
  const todayStr = formatLongDate(now);
  const currentTime = formatTime(now);
  const shortDate = formatShortDate(now);

  const totalToday = stats.todayQueued + stats.todayMissed + stats.todayServed;
  const completionRate = totalToday > 0 ? Math.round((stats.todayServed / totalToday) * 100) : 0;
  const missedRate = totalToday > 0 ? Math.round((stats.todayMissed / totalToday) * 100) : 0;

  return (
    <div className="w-full motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
      <div className="w-full space-y-6">
        
        {/* Compact Hero Header - Theme Aware */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
          <div className="relative z-10">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight mb-1 text-foreground">
                  Welcome back{userDept ? `, ${userDept.userName.split(' ')[0]}` : ""}!
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Here&apos;s what&apos;s happening with your queue today
                </p>
                {userDept && (
                  <div className="flex items-center gap-2 mt-3 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-xl w-fit">
                    <Building2 className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs font-medium text-primary">
                      {userDept.departmentName}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-secondary/50 border border-border rounded-xl">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-[11px] sm:text-xs font-semibold text-foreground">
                    {shortDate}
                  </span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-secondary/50 border border-border rounded-xl">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-[11px] sm:text-xs font-semibold text-foreground tabular-nums">
                    {currentTime}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-primary/5 blur-3xl" />
        </div>

        {/* Compact Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          
          {/* Active Queue */}
          <div className="group relative overflow-hidden rounded-2xl bg-card border border-border p-4 transition-all duration-200 motion-safe:hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute -top-10 -right-10 w-28 h-28 bg-emerald-500/10 rounded-full blur-2xl" />
            
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-2">
                <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                  <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="flex items-center gap-1 text-[10px] sm:text-xs font-semibold px-1.5 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full text-emerald-600 dark:text-emerald-400">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                  <span>LIVE</span>
                </div>
              </div>
              
              <p className="text-[10px] sm:text-xs text-muted-foreground mb-1 uppercase tracking-wide">
                Active Queue
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-foreground mb-0.5 tabular-nums">
                {stats.activeQueue}
              </p>
              <p className="text-[10px] sm:text-xs text-muted-foreground">
                Waiting now
              </p>
            </div>
          </div>

          {/* Success Rate */}
          <div className="group relative overflow-hidden rounded-2xl bg-card border border-border p-4 transition-all duration-200 motion-safe:hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute -top-10 -right-10 w-28 h-28 bg-sky-500/10 rounded-full blur-2xl" />
            
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-2">
                <div className="p-2 bg-sky-500/10 rounded-xl border border-sky-500/20">
                  <TrendingUp className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                </div>
                <div className={`flex items-center gap-1 text-[10px] sm:text-xs font-medium px-1.5 py-0.5 rounded-full ${
                  completionRate >= 70 
                    ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400" 
                    : "bg-orange-500/10 border border-orange-500/20 text-orange-600 dark:text-orange-400"
                }`}>
                  {completionRate >= 70 ? (
                    <ArrowUpRight className="w-3 h-3" />
                  ) : (
                    <ArrowDownRight className="w-3 h-3" />
                  )}
                  <span className="tabular-nums">{completionRate}%</span>
                </div>
              </div>
              
              <p className="text-[10px] sm:text-xs text-muted-foreground mb-1 uppercase tracking-wide">
                Success Rate
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-foreground mb-0.5 tabular-nums">
                {completionRate}%
              </p>
              <p className="text-[10px] sm:text-xs text-muted-foreground">
                Completion today
              </p>
            </div>
          </div>

          {/* Average Wait Time */}
          <div className="group relative overflow-hidden rounded-2xl bg-card border border-border p-4 transition-all duration-200 motion-safe:hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute -top-10 -right-10 w-28 h-28 bg-orange-500/10 rounded-full blur-2xl" />
            
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-2">
                <div className="p-2 bg-orange-500/10 rounded-xl border border-orange-500/20">
                  <Clock className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                </div>
                <span className="text-[10px] sm:text-xs font-semibold text-orange-600 dark:text-orange-400 px-1.5 py-0.5 bg-orange-500/10 border border-orange-500/20 rounded-full">
                  EST.
                </span>
              </div>
              
              <p className="text-[10px] sm:text-xs text-muted-foreground mb-1 uppercase tracking-wide">
                Avg Wait Time
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-foreground mb-0.5 tabular-nums">
                ~{stats.avgWaitTime}m
              </p>
              <p className="text-[10px] sm:text-xs text-muted-foreground">
                Current estimate
              </p>
            </div>
          </div>

          {/* Peak Hour */}
          <div className="group relative overflow-hidden rounded-2xl bg-card border border-border p-4 transition-all duration-200 motion-safe:hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute -top-10 -right-10 w-28 h-28 bg-violet-500/10 rounded-full blur-2xl" />
            
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-2">
                <div className="p-2 bg-violet-500/10 rounded-xl border border-violet-500/20">
                  <Zap className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                </div>
                <span className="text-[10px] sm:text-xs font-semibold text-violet-600 dark:text-violet-400 px-1.5 py-0.5 bg-violet-500/10 border border-violet-500/20 rounded-full">
                  PEAK
                </span>
              </div>
              
              <p className="text-[10px] sm:text-xs text-muted-foreground mb-1 uppercase tracking-wide">
                Peak Hour
              </p>
              <p className="text-lg sm:text-xl font-bold text-foreground mb-0.5">
                {stats.peakHour}
              </p>
              <p className="text-[10px] sm:text-xs text-muted-foreground">
                Busiest today
              </p>
            </div>
          </div>

          {/* Missed Rate */}
          <div className="group relative overflow-hidden rounded-2xl bg-card border border-border p-4 transition-all duration-200 motion-safe:hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute -top-10 -right-10 w-28 h-28 bg-rose-500/10 rounded-full blur-2xl" />
            
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-2">
                <div className="p-2 bg-rose-500/10 rounded-xl border border-rose-500/20">
                  <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                </div>
                <span className="text-[10px] sm:text-xs font-semibold text-rose-600 dark:text-rose-400 px-1.5 py-0.5 bg-rose-500/10 border border-rose-500/20 rounded-full tabular-nums">
                  {missedRate}%
                </span>
              </div>
              
              <p className="text-[10px] sm:text-xs text-muted-foreground mb-1 uppercase tracking-wide">
                Missed Today
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-foreground mb-0.5 tabular-nums">
                {stats.todayMissed}
              </p>
              <p className="text-[10px] sm:text-xs text-muted-foreground">
                No shows
              </p>
            </div>
          </div>
        </div>

        {/* Compact Performance Cards */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base sm:text-lg font-semibold text-foreground">Today's Performance</h2>
            <span className="text-xs text-muted-foreground">{todayStr}</span>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
            {/* Today Served */}
            <div className="group relative overflow-hidden rounded-2xl bg-card border border-border p-5 transition-all duration-200 hover:shadow-md">
              <div className="absolute -top-14 -right-16 w-44 h-44 bg-emerald-500/10 rounded-full blur-3xl" />
              
              <div className="relative z-10">
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-muted-foreground mb-1 uppercase tracking-wide">
                  Today Served
                </p>
                <p className="text-3xl sm:text-4xl font-bold text-foreground mb-2 tabular-nums">
                  {stats.todayServed}
                </p>
                <p className="text-xs text-muted-foreground">
                  Successfully completed
                </p>
              </div>
            </div>

            {/* Total Served */}
            <div className="group relative overflow-hidden rounded-2xl bg-card border border-border p-5 transition-all duration-200 hover:shadow-md">
              <div className="absolute -top-14 -right-16 w-44 h-44 bg-sky-500/10 rounded-full blur-3xl" />
              
              <div className="relative z-10">
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2.5 bg-sky-500/10 border border-sky-500/20 rounded-xl">
                    <BarChart3 className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                  </div>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-muted-foreground mb-1 uppercase tracking-wide">
                  Total Served
                </p>
                <p className="text-3xl sm:text-4xl font-bold text-foreground mb-2 tabular-nums">
                  {stats.totalServed}
                </p>
                <p className="text-xs text-muted-foreground">
                  All-time completions
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Compact Quick Actions */}
        <div>
          <h2 className="text-base sm:text-lg font-semibold mb-3 text-foreground">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            
            <Link
              href="/call/queue"
              className="group relative overflow-hidden rounded-2xl bg-card border border-border p-4 transition-all duration-200 hover:shadow-md"
            >
              <div className="absolute -top-14 -right-16 w-44 h-44 bg-emerald-500/10 rounded-full blur-3xl opacity-60" />
              
              <div className="relative z-10">
                <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl w-fit mb-3">
                  <ListChecks className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <h3 className="font-semibold text-base mb-1 text-foreground">
                  View Queue
                </h3>
                <p className="text-xs text-muted-foreground mb-2">
                  Manage active queue entries
                </p>
                <div className="flex items-center text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  Go to queue
                  <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </div>
            </Link>

            <Link
              href="/monthly-graph/daily"
              className="group relative overflow-hidden rounded-2xl bg-card border border-border p-4 transition-all duration-200 hover:shadow-md"
            >
              <div className="absolute -top-14 -right-16 w-44 h-44 bg-sky-500/10 rounded-full blur-3xl opacity-60" />
              
              <div className="relative z-10">
                <div className="p-2.5 bg-sky-500/10 border border-sky-500/20 rounded-xl w-fit mb-3">
                  <TrendingUp className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                </div>
                <h3 className="font-semibold text-base mb-1 text-foreground">
                  Daily Analytics
                </h3>
                <p className="text-xs text-muted-foreground mb-2">
                  View weekly performance trends
                </p>
                <div className="flex items-center text-xs font-semibold text-sky-600 dark:text-sky-400">
                  View analytics
                  <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </div>
            </Link>

            <Link
              href="/monthly-graph/monthly"
              className="group relative overflow-hidden rounded-2xl bg-card border border-border p-4 transition-all duration-200 hover:shadow-md"
            >
              <div className="absolute -top-14 -right-16 w-44 h-44 bg-rose-500/10 rounded-full blur-3xl opacity-60" />
              
              <div className="relative z-10">
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-xl w-fit mb-3">
                  <BarChart3 className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                </div>
                <h3 className="font-semibold text-base mb-1 text-foreground">
                  Monthly Analytics
                </h3>
                <p className="text-xs text-muted-foreground mb-2">
                  Explore yearly insights
                </p>
                <div className="flex items-center text-xs font-semibold text-rose-600 dark:text-rose-400">
                  View reports
                  <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}