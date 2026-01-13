// app/(admin)/dashboard/page.tsx - ULTRA MODERN VERSION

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
  Sparkles,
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
    <div className="w-full min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8 space-y-6 py-6">
        
        {/* Ultra Modern Hero Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary/90 to-primary/70 p-8 shadow-2xl shadow-primary/20">
          {/* Animated Background Orbs */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full blur-3xl animate-pulse delay-700" />
          
          <div className="relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <div className="relative">
                    <div className="absolute inset-0 bg-white/20 rounded-full animate-ping" />
                    <Sparkles className="w-8 h-8 text-white relative z-10" />
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                    Welcome back{userDept ? `, ${userDept.userName.split(' ')[0]}` : ''}! 👋
                  </h1>
                </div>
                <p className="text-white/90 text-base mb-4">
                  Real-time insights into your queue performance
                </p>
                
                {userDept && (
                  <div className="inline-flex items-center gap-3 px-5 py-2.5 bg-white/20 backdrop-blur-xl border border-white/30 rounded-xl shadow-lg">
                    <Building2 className="w-5 h-5 text-white" />
                    <span className="text-sm font-semibold text-white">
                      {userDept.departmentName}
                    </span>
                  </div>
                )}
              </div>
              
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-3 px-5 py-3 bg-white/20 backdrop-blur-xl border border-white/30 rounded-xl shadow-lg">
                  <Calendar className="w-5 h-5 text-white" />
                  <span className="text-sm font-semibold text-white">
                    {shortDate}
                  </span>
                </div>
                <div className="flex items-center gap-3 px-5 py-3 bg-white/20 backdrop-blur-xl border border-white/30 rounded-xl shadow-lg">
                  <Clock className="w-5 h-5 text-white" />
                  <span className="text-sm font-semibold text-white tabular-nums">
                    {currentTime}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Premium Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          
          {/* Active Queue - Live Pulse */}
          <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500/20 via-emerald-500/10 to-transparent border border-emerald-500/30 backdrop-blur-sm p-6 hover:scale-105 hover:shadow-2xl hover:shadow-emerald-500/30 transition-all duration-500">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-500/20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
            
            <div className="relative z-10 space-y-4">
              <div className="flex items-start justify-between">
                <div className="p-3 bg-emerald-500/20 rounded-xl backdrop-blur-sm group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  <Users className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/20 rounded-full">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">LIVE</span>
                </div>
              </div>
              
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                  Active Queue
                </p>
                <p className="text-4xl font-black text-foreground mb-1 tabular-nums">
                  {stats.activeQueue}
                </p>
                <p className="text-xs text-muted-foreground">
                  Customers waiting
                </p>
              </div>
            </div>
          </div>

          {/* Success Rate - Dynamic Indicator */}
          <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-500/20 via-sky-500/10 to-transparent border border-sky-500/30 backdrop-blur-sm p-6 hover:scale-105 hover:shadow-2xl hover:shadow-sky-500/30 transition-all duration-500">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-sky-500/20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
            
            <div className="relative z-10 space-y-4">
              <div className="flex items-start justify-between">
                <div className="p-3 bg-sky-500/20 rounded-xl backdrop-blur-sm group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  <TrendingUp className="w-6 h-6 text-sky-600 dark:text-sky-400" />
                </div>
                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${
                  completionRate >= 70 
                    ? "bg-emerald-500/20 text-emerald-600" 
                    : "bg-orange-500/20 text-orange-600"
                }`}>
                  {completionRate >= 70 ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4" />
                  )}
                  <span className="text-xs font-bold tabular-nums">{completionRate}%</span>
                </div>
              </div>
              
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                  Success Rate
                </p>
                <p className="text-4xl font-black text-foreground mb-1 tabular-nums">
                  {completionRate}%
                </p>
                <p className="text-xs text-muted-foreground">
                  Completion today
                </p>
              </div>
            </div>
          </div>

          {/* Average Wait Time */}
          <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-500/20 via-orange-500/10 to-transparent border border-orange-500/30 backdrop-blur-sm p-6 hover:scale-105 hover:shadow-2xl hover:shadow-orange-500/30 transition-all duration-500">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-orange-500/20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
            
            <div className="relative z-10 space-y-4">
              <div className="flex items-start justify-between">
                <div className="p-3 bg-orange-500/20 rounded-xl backdrop-blur-sm group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  <Clock className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                </div>
                <span className="text-xs font-bold text-orange-600 dark:text-orange-400 px-2.5 py-1 bg-orange-500/20 rounded-full">
                  EST.
                </span>
              </div>
              
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                  Avg Wait Time
                </p>
                <p className="text-4xl font-black text-foreground mb-1 tabular-nums">
                  ~{stats.avgWaitTime}m
                </p>
                <p className="text-xs text-muted-foreground">
                  Current estimate
                </p>
              </div>
            </div>
          </div>

          {/* Peak Hour */}
          <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500/20 via-violet-500/10 to-transparent border border-violet-500/30 backdrop-blur-sm p-6 hover:scale-105 hover:shadow-2xl hover:shadow-violet-500/30 transition-all duration-500">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-violet-500/20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
            
            <div className="relative z-10 space-y-4">
              <div className="flex items-start justify-between">
                <div className="p-3 bg-violet-500/20 rounded-xl backdrop-blur-sm group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  <Zap className="w-6 h-6 text-violet-600 dark:text-violet-400" />
                </div>
                <span className="text-xs font-bold text-violet-600 dark:text-violet-400 px-2.5 py-1 bg-violet-500/20 rounded-full">
                  PEAK
                </span>
              </div>
              
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                  Peak Hour
                </p>
                <p className="text-2xl font-black text-foreground mb-1">
                  {stats.peakHour}
                </p>
                <p className="text-xs text-muted-foreground">
                  Busiest today
                </p>
              </div>
            </div>
          </div>

          {/* Missed Rate */}
          <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-500/20 via-rose-500/10 to-transparent border border-rose-500/30 backdrop-blur-sm p-6 hover:scale-105 hover:shadow-2xl hover:shadow-rose-500/30 transition-all duration-500">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-rose-500/20 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
            
            <div className="relative z-10 space-y-4">
              <div className="flex items-start justify-between">
                <div className="p-3 bg-rose-500/20 rounded-xl backdrop-blur-sm group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  <XCircle className="w-6 h-6 text-rose-600 dark:text-rose-400" />
                </div>
                <span className="text-xs font-bold text-rose-600 dark:text-rose-400 px-2.5 py-1 bg-rose-500/20 rounded-full tabular-nums">
                  {missedRate}%
                </span>
              </div>
              
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                  Missed Today
                </p>
                <p className="text-4xl font-black text-foreground mb-1 tabular-nums">
                  {stats.todayMissed}
                </p>
                <p className="text-xs text-muted-foreground">
                  No shows
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Performance Cards */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold">Today's Performance</h2>
            <span className="text-sm text-muted-foreground font-medium">{todayStr}</span>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Today Served */}
            <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500/20 via-emerald-500/5 to-transparent border border-emerald-500/30 backdrop-blur-sm p-8 hover:scale-[1.02] hover:shadow-2xl hover:shadow-emerald-500/20 transition-all duration-500">
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-700" />
              
              <div className="relative z-10">
                <div className="flex items-start justify-between mb-6">
                  <div className="p-4 bg-emerald-500/20 rounded-2xl backdrop-blur-sm group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                    <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                  </div>
                </div>
                <p className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wider">
                  Today Served
                </p>
                <p className="text-6xl font-black text-foreground mb-3 tabular-nums">
                  {stats.todayServed}
                </p>
                <p className="text-sm text-muted-foreground">
                  Successfully completed transactions
                </p>
              </div>
            </div>

            {/* Total Served */}
            <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-500/20 via-sky-500/5 to-transparent border border-sky-500/30 backdrop-blur-sm p-8 hover:scale-[1.02] hover:shadow-2xl hover:shadow-sky-500/20 transition-all duration-500">
              <div className="absolute top-0 right-0 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-700" />
              
              <div className="relative z-10">
                <div className="flex items-start justify-between mb-6">
                  <div className="p-4 bg-sky-500/20 rounded-2xl backdrop-blur-sm group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                    <BarChart3 className="w-8 h-8 text-sky-600 dark:text-sky-400" />
                  </div>
                </div>
                <p className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wider">
                  Total Served
                </p>
                <p className="text-6xl font-black text-foreground mb-3 tabular-nums">
                  {stats.totalServed}
                </p>
                <p className="text-sm text-muted-foreground">
                  All-time completions
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Premium Quick Actions */}
        <div>
          <h2 className="text-2xl font-bold mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            <Link
              href="/call/queue"
              className="group relative overflow-hidden rounded-2xl bg-card/50 backdrop-blur-sm border border-border p-6 hover:scale-[1.02] hover:border-emerald-500/50 hover:shadow-2xl hover:shadow-emerald-500/20 transition-all duration-500"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
              
              <div className="relative z-10">
                <div className="p-3 bg-emerald-500/10 rounded-xl w-fit mb-4 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  <ListChecks className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
                </div>
                <h3 className="font-bold text-xl mb-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  View Queue
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Manage and monitor active queue entries in real-time
                </p>
                <div className="flex items-center text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  Go to queue
                  <ArrowUpRight className="w-4 h-4 ml-2 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </div>
              </div>
            </Link>

            <Link
              href="/monthly-graph/daily"
              className="group relative overflow-hidden rounded-2xl bg-card/50 backdrop-blur-sm border border-border p-6 hover:scale-[1.02] hover:border-sky-500/50 hover:shadow-2xl hover:shadow-sky-500/20 transition-all duration-500"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-sky-500/10 via-sky-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
              
              <div className="relative z-10">
                <div className="p-3 bg-sky-500/10 rounded-xl w-fit mb-4 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  <TrendingUp className="w-7 h-7 text-sky-600 dark:text-sky-400" />
                </div>
                <h3 className="font-bold text-xl mb-2 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                  Daily Analytics
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Explore weekly performance trends and insights
                </p>
                <div className="flex items-center text-sm font-semibold text-sky-600 dark:text-sky-400">
                  View analytics
                  <ArrowUpRight className="w-4 h-4 ml-2 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </div>
              </div>
            </Link>

            <Link
              href="/monthly-graph/monthly"
              className="group relative overflow-hidden rounded-2xl bg-card/50 backdrop-blur-sm border border-border p-6 hover:scale-[1.02] hover:border-rose-500/50 hover:shadow-2xl hover:shadow-rose-500/20 transition-all duration-500"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-rose-500/10 via-rose-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-500" />
              
              <div className="relative z-10">
                <div className="p-3 bg-rose-500/10 rounded-xl w-fit mb-4 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                  <BarChart3 className="w-7 h-7 text-rose-600 dark:text-rose-400" />
                </div>
                <h3 className="font-bold text-xl mb-2 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                  Monthly Analytics
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Deep dive into yearly insights and patterns
                </p>
                <div className="flex items-center text-sm font-semibold text-rose-600 dark:text-rose-400">
                  View reports
                  <ArrowUpRight className="w-4 h-4 ml-2 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}