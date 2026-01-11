// app/(admin)/dashboard/page.tsx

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

    // Get counter's assigned services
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

    // Get first assigned service to determine department
    const serviceId = counter.AssignedService || 
                      counter.AssignedService1 || 
                      counter.AssignedService2 || 
                      counter.AssignedService3 || 
                      counter.AssignedService4;

    if (!serviceId) {
      return null;
    }

    // Get department from service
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
  // Get user's department
  const userDept = await getUserDepartment();
  
  // Fetch stats filtered by department (if user has one)
  const stats = await fetchDashboardStats(userDept?.departmentId);
  
  // Create date in Manila timezone
  const now = new Date();
  const manilaTime = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Manila" }));
  
  const todayStr = formatLongDate(manilaTime);
  const currentTime = formatTime(manilaTime);
  const shortDate = formatShortDate(manilaTime);

  const totalToday = stats.todayQueued + stats.todayMissed + stats.todayServed;
  const completionRate =
    totalToday > 0
      ? Math.round((stats.todayServed / totalToday) * 100)
      : 0;
  const missedRate =
    totalToday > 0
      ? Math.round((stats.todayMissed / totalToday) * 100)
      : 0;

  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-7xl px-3 sm:px-4 lg:px-6 space-y-4 sm:space-y-5 pb-6 sm:pb-8">
        {/* Hero Header */}
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-border p-4 sm:p-5">
          <div className="relative z-10">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight mb-1">
                  Welcome back{userDept ? `, ${userDept.userName.split(' ')[0]}` : ''}! 👋
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Here&apos;s what&apos;s happening with your queue today
                </p>
                {userDept && (
                  <div className="flex items-center gap-2 mt-2 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-lg w-fit">
                    <Building2 className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs font-medium text-primary">
                      {userDept.departmentName}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-background/80 backdrop-blur-sm border border-border rounded-lg shadow-sm">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-[11px] sm:text-xs font-medium">
                    {shortDate}
                  </span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-background/80 backdrop-blur-sm border border-border rounded-lg shadow-sm">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-[11px] sm:text-xs font-medium">
                    {currentTime}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="absolute top-0 right-0 w-40 sm:w-48 h-40 sm:h-48 bg-primary/5 rounded-full blur-3xl -z-0" />
        </div>

        {/* Metrics Overview */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Active Queue */}
          <div className="group bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border border-emerald-500/20 rounded-xl p-3 sm:p-4 hover:shadow-lg hover:shadow-emerald-500/10 transition-all duration-300">
            <div className="flex items-start justify-between mb-2">
              <div className="p-2 bg-emerald-500/10 rounded-lg group-hover:scale-110 transition-transform">
                <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="flex items-center gap-1 text-[11px] sm:text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Activity className="w-3 h-3" />
                Live
              </div>
            </div>
            <div>
              <p className="text-[11px] sm:text-xs text-muted-foreground mb-1">
                Active Queue
              </p>
              <p className="text-xl sm:text-2xl font-bold text-foreground">
                {stats.activeQueue}
              </p>
              <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
                Waiting now
              </p>
            </div>
          </div>

          {/* Completion Rate */}
          <div className="group bg-gradient-to-br from-sky-500/10 to-sky-500/5 border border-sky-500/20 rounded-xl p-3 sm:p-4 hover:shadow-lg hover:shadow-sky-500/10 transition-all duration-300">
            <div className="flex items-start justify-between mb-2">
              <div className="p-2 bg-sky-500/10 rounded-lg group-hover:scale-110 transition-transform">
                <TrendingUp className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              </div>
              <div
                className={`flex items-center gap-1 text-[11px] sm:text-xs font-medium ${
                  completionRate >= 70
                    ? "text-emerald-600"
                    : "text-orange-600"
                }`}
              >
                {completionRate >= 70 ? (
                  <ArrowUpRight className="w-3 h-3" />
                ) : (
                  <ArrowDownRight className="w-3 h-3" />
                )}
                {completionRate}%
              </div>
            </div>
            <div>
              <p className="text-[11px] sm:text-xs text-muted-foreground mb-1">
                Success Rate
              </p>
              <p className="text-xl sm:text-2xl font-bold text-foreground">
                {completionRate}%
              </p>
              <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
                Completion today
              </p>
            </div>
          </div>

          {/* Average Wait Time */}
          <div className="group bg-gradient-to-br from-orange-500/10 to-orange-500/5 border border-orange-500/20 rounded-xl p-3 sm:p-4 hover:shadow-lg hover:shadow-orange-500/10 transition-all duration-300">
            <div className="flex items-start justify-between mb-2">
              <div className="p-2 bg-orange-500/10 rounded-lg group-hover:scale-110 transition-transform">
                <Clock className="w-4 h-4 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="text-[11px] sm:text-xs font-medium text-orange-600 dark:text-orange-400">
                Est.
              </div>
            </div>
            <div>
              <p className="text-[11px] sm:text-xs text-muted-foreground mb-1">
                Avg Wait Time
              </p>
              <p className="text-xl sm:text-2xl font-bold text-foreground">
                ~{stats.avgWaitTime}m
              </p>
              <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
                Current estimate
              </p>
            </div>
          </div>

          {/* Peak Hour */}
          <div className="group bg-gradient-to-br from-violet-500/10 to-violet-500/5 border border-violet-500/20 rounded-xl p-3 sm:p-4 hover:shadow-lg hover:shadow-violet-500/10 transition-all duration-300">
            <div className="flex items-start justify-between mb-2">
              <div className="p-2 bg-violet-500/10 rounded-lg group-hover:scale-110 transition-transform">
                <Zap className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              </div>
              <div className="text-[11px] sm:text-xs font-medium text-violet-600 dark:text-violet-400">
                Peak
              </div>
            </div>
            <div>
              <p className="text-[11px] sm:text-xs text-muted-foreground mb-1">
                Peak Hour
              </p>
              <p className="text-xl sm:text-2xl font-bold text-foreground">
                {stats.peakHour}
              </p>
              <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
                Busiest today
              </p>
            </div>
          </div>

          {/* Missed Rate */}
          <div className="group bg-gradient-to-br from-rose-500/10 to-rose-500/5 border border-rose-500/20 rounded-xl p-3 sm:p-4 hover:shadow-lg hover:shadow-rose-500/10 transition-all duration-300">
            <div className="flex items-start justify-between mb-2">
              <div className="p-2 bg-rose-500/10 rounded-lg group-hover:scale-110 transition-transform">
                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              </div>
              <div className="text-[11px] sm:text-xs font-medium text-rose-600 dark:text-rose-400">
                {missedRate}%
              </div>
            </div>
            <div>
              <p className="text-[11px] sm:text-xs text-muted-foreground mb-1">
                Missed Today
              </p>
              <p className="text-xl sm:text-2xl font-bold text-foreground">
                {stats.todayMissed}
              </p>
              <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
                No shows
              </p>
            </div>
          </div>
        </div>

        {/* Today's Performance */}
        <div>
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-3">
            <h2 className="text-base sm:text-lg font-semibold">
              Today&apos;s Performance
            </h2>
            <div className="text-xs text-muted-foreground">{todayStr}</div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
            {/* Today Served */}
            <div className="group bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border border-emerald-500/20 rounded-xl p-4 sm:p-5 hover:shadow-lg hover:shadow-emerald-500/10 transition-all duration-300">
              <div className="flex items-start justify-between mb-3">
                <div className="p-2.5 bg-emerald-500/10 rounded-lg group-hover:scale-110 transition-transform">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-foreground mb-1">
                  Today Served
                </p>
                <p className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
                  {stats.todayServed}
                </p>
                <p className="text-xs text-muted-foreground">
                  Successfully completed
                </p>
              </div>
            </div>

            {/* Total Served */}
            <div className="group bg-gradient-to-br from-sky-500/10 to-sky-500/5 border border-sky-500/20 rounded-xl p-4 sm:p-5 hover:shadow-lg hover:shadow-sky-500/10 transition-all duration-300">
              <div className="flex items-start justify-between mb-3">
                <div className="p-2.5 bg-sky-500/10 rounded-lg group-hover:scale-110 transition-transform">
                  <BarChart3 className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-foreground mb-1">
                  Total Served
                </p>
                <p className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
                  {stats.totalServed}
                </p>
                <p className="text-xs text-muted-foreground">
                  All-time completions
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-base sm:text-lg font-semibold mb-3">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Link
              href="/call/queue"
              className="group relative overflow-hidden bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300"
            >
              <div className="relative z-10">
                <div className="p-2.5 bg-emerald-500/10 rounded-lg w-fit mb-3 group-hover:scale-110 transition-transform">
                  <ListChecks className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <h3 className="font-semibold text-base mb-1 group-hover:text-primary transition-colors">
                  View Queue
                </h3>
                <p className="text-xs text-muted-foreground mb-2">
                  Manage active queue entries
                </p>
                <div className="flex items-center text-xs font-medium text-primary">
                  Go to queue
                  <ArrowUpRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </div>
              </div>
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>

            <Link
              href="/monthly-graph/daily"
              className="group relative overflow-hidden bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300"
            >
              <div className="relative z-10">
                <div className="p-2.5 bg-sky-500/10 rounded-lg w-fit mb-3 group-hover:scale-110 transition-transform">
                  <TrendingUp className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                </div>
                <h3 className="font-semibold text-base mb-1 group-hover:text-primary transition-colors">
                  Daily Analytics
                </h3>
                <p className="text-xs text-muted-foreground mb-2">
                  View weekly performance trends
                </p>
                <div className="flex items-center text-xs font-medium text-primary">
                  View analytics
                  <ArrowUpRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </div>
              </div>
              <div className="absolute inset-0 bg-gradient-to-br from-sky-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>

            <Link
              href="/monthly-graph/monthly"
              className="group relative overflow-hidden bg-card border border-border rounded-xl p-4 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300"
            >
              <div className="relative z-10">
                <div className="p-2.5 bg-rose-500/10 rounded-lg w-fit mb-3 group-hover:scale-110 transition-transform">
                  <BarChart3 className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                </div>
                <h3 className="font-semibold text-base mb-1 group-hover:text-primary transition-colors">
                  Monthly Analytics
                </h3>
                <p className="text-xs text-muted-foreground mb-2">
                  Explore yearly insights
                </p>
                <div className="flex items-center text-xs font-medium text-primary">
                  View reports
                  <ArrowUpRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </div>
              </div>
              <div className="absolute inset-0 bg-gradient-to-br from-rose-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}