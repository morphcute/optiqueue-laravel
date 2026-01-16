// src/app/student/dashboard/page.tsx - REDESIGNED 2026
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { checkAndResetCredits } from "@/lib/reset-credits";
import { CreditResetCountdown } from "@/components/credit-reset-countdown";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { logoutAction } from "@/app/actions/logout";
import { VirtualQueue } from "@/components/student/virtual-queue";
import { Toaster } from "react-hot-toast";
import { ChatSupport } from "@/components/student/chat-support";
import { auth } from "@/auth";
import { StudentDashboardClient } from "./student-dashboard-client";

export const metadata: Metadata = {
  title: "Student Dashboard | OptiQueue",
};

export const dynamic = "force-dynamic";

async function getCurrentUser() {
  const session = await auth();
  if (!session?.user?.email) redirect("/");

  const user = await prisma.user.findFirst({
    where: { Email: session.user.email, status: "Active" },
  });

  if (!user) redirect("/");
  const normalizedRole = user.Role.toUpperCase();
  if (normalizedRole !== "STUDENT") redirect("/dashboard");

  return user;
}

async function getStudentTickets(userId: number) {
  const tickets = await prisma.studentTicket.findMany({
    where: { userId },
    include: {
      queue: {
        select: {
          PreferredPrefix: true,
          TicketNumber: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return tickets;
}

async function getQueueInsights(userId: number) {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const weeklyTickets = await prisma.studentTicket.count({
    where: { userId, createdAt: { gte: startOfWeek } },
  });

  const departmentStats = await prisma.studentTicket.groupBy({
    by: ["departmentName"],
    where: { userId },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    take: 1,
  });

  return {
    weeklyTickets,
    favoriteLocation: departmentStats[0]?.departmentName || "N/A",
  };
}

async function getStudentStats(userId: number) {
  const [total, completed, noShows, canceled] = await Promise.all([
    prisma.studentTicket.count({ where: { userId } }),
    prisma.studentTicket.count({ where: { userId, status: "completed" } }),
    prisma.studentTicket.count({ where: { userId, status: "no_show" } }),
    prisma.studentTicket.count({ where: { userId, status: "canceled" } }),
  ]);
  return { total, completed, noShows, canceled };
}

async function getDepartmentLoads() {
  const rows = await prisma.queue.groupBy({
    by: ["ServiceID"],
    where: { Called: 0, Missed: 0 },
    _count: { QueueID: true },
  });

  if (!rows.length) return [];

  const byService: Record<number, number> = {};
  for (const r of rows) {
    byService[r.ServiceID] = r._count.QueueID;
  }

  const services = await prisma.service.findMany({
    where: {
      ServiceID: { in: Object.keys(byService).map((id) => Number(id)) },
      status: "Active",
    },
    include: { department: true },
  });

  type DeptAgg = { id: number; name: string; count: number };
  const deptMap = new Map<number, DeptAgg>();

  for (const s of services) {
    const count = byService[s.ServiceID] ?? 0;
    if (!count) continue;
    const existing = deptMap.get(s.departmentId);
    if (existing) {
      existing.count += count;
    } else {
      deptMap.set(s.departmentId, {
        id: s.departmentId,
        name: s.department.name,
        count,
      });
    }
  }

  const list = Array.from(deptMap.values()).sort((a, b) => b.count - a.count);
  const top = list.slice(0, 4);
  const max = top[0]?.count ?? 0;

  return top.map((d) => {
    let level: "low" | "medium" | "high" = "low";
    if (max > 0) {
      const ratio = d.count / max;
      if (ratio >= 0.66) level = "high";
      else if (ratio >= 0.33) level = "medium";
    }
    return { ...d, level };
  });
}

export default async function StudentDashboard() {
  const user = await getCurrentUser();
  const wasReset = await checkAndResetCredits(user.UserID);

  let currentUser = user;
  if (wasReset) {
    const refreshedUser = await prisma.user.findUnique({
      where: { UserID: user.UserID },
    });
    if (refreshedUser) currentUser = refreshedUser;
  }

  const [recentTicketsRaw, insights, stats, deptLoads] = await Promise.all([
    getStudentTickets(currentUser.UserID),
    getQueueInsights(currentUser.UserID),
    getStudentStats(currentUser.UserID),
    getDepartmentLoads(),
  ]);

  const recentTickets = recentTicketsRaw.map((t) => {
    const fullTicket = `${t.queue?.PreferredPrefix ?? ""}${
      t.queue?.TicketNumber ?? ""
    }`;
    return {
      id: t.id,
      ticketNumber: fullTicket || t.ticketNumber,
      serviceName: t.serviceName,
      departmentName: t.departmentName,
      createdAt: t.createdAt.toISOString(),
      status: t.status as
        | "waiting"
        | "called"
        | "serving"
        | "completed"
        | "no_show"
        | "canceled",
    };
  });

  const isSuspended =
    currentUser.is_suspended &&
    currentUser.suspended_until &&
    currentUser.suspended_until > new Date();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-50 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <Toaster position="top-center" />
      <ChatSupport />

      {/* Minimalist Header */}
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 shadow-sm">
              <svg className="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div className="leading-none">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-50">OptiQueue</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-500">Student Portal</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </Button>
            <ThemeToggle />
            <form action={async () => {
              "use server";
              await logoutAction(currentUser.UserID);
            }}>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" type="submit">
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </Button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        {/* Welcome Section - Simplified */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
              Welcome back, {currentUser.Name}! 👋
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>
          <CreditResetCountdown />
        </div>

        {/* Suspension Warning */}
        {isSuspended && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/30 dark:bg-red-950/20">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-red-100 dark:bg-red-900/40">
              <svg className="h-5 w-5 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="flex-1 space-y-1">
              <h3 className="text-sm font-semibold text-red-900 dark:text-red-100">Account Suspended</h3>
              <p className="text-xs text-red-800 dark:text-red-200">
                {currentUser.suspension_reason || "Your account has been temporarily suspended due to policy violations."}
              </p>
              <p className="text-[11px] text-red-700 dark:text-red-300">
                Suspension ends: <span className="font-semibold">{currentUser.suspended_until?.toLocaleString()}</span>
              </p>
            </div>
          </div>
        )}

        {/* Main Grid Layout */}
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          {/* Left Column - Main Content */}
          <div className="space-y-6">
            {/* Hero Action Card - Join Queue */}
            {!isSuspended && currentUser.queue_credits > 0 ? (
              <Card className="overflow-hidden border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-purple-50 shadow-xl dark:border-indigo-900/30 dark:from-indigo-950/30 dark:via-slate-900 dark:to-purple-950/30">
                <CardHeader className="border-b border-indigo-100 bg-white/50 backdrop-blur-sm dark:border-indigo-900/30 dark:bg-slate-900/50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30">
                        <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                      </div>
                      <div>
                        <CardTitle className="text-lg font-bold">Join a Queue</CardTitle>
                        <CardDescription className="text-xs">Select department and service to get your virtual ticket</CardDescription>
                      </div>
                    </div>
                    <a href="/public-queue">
                      <Button variant="ghost" size="sm" className="gap-1 rounded-lg text-xs">
                        View Live Queue
                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </Button>
                    </a>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <VirtualQueue userId={currentUser.UserID} availableCredits={currentUser.queue_credits} />
                </CardContent>
              </Card>
            ) : (
              <Card className="overflow-hidden border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
                <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                    <svg className="h-8 w-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold">{isSuspended ? "Account Suspended" : "No Credits Left"}</h3>
                    <p className="max-w-md text-sm text-slate-600 dark:text-slate-400">
                      {isSuspended
                        ? "Your account is currently suspended. Please contact support for assistance."
                        : "You have used all your queue credits for today. Credits will refresh automatically at midnight."}
                    </p>
                  </div>
                  <Button disabled variant="outline" className="rounded-xl">Queue Access Locked</Button>
                </CardContent>
              </Card>
            )}

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Card className="overflow-hidden border-emerald-200 bg-gradient-to-br from-emerald-50 to-emerald-100 dark:border-emerald-900/30 dark:from-emerald-950/30 dark:to-emerald-900/20">
                <CardContent className="flex flex-col items-center justify-center gap-2 py-6">
                  <div className="text-3xl font-black text-emerald-700 dark:text-emerald-300">{stats.total}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Total Queues</div>
                </CardContent>
              </Card>
              
              <Card className="overflow-hidden border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100 dark:border-blue-900/30 dark:from-blue-950/30 dark:to-blue-900/20">
                <CardContent className="flex flex-col items-center justify-center gap-2 py-6">
                  <div className="text-3xl font-black text-blue-700 dark:text-blue-300">{stats.completed}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Completed</div>
                </CardContent>
              </Card>
              
              <Card className="overflow-hidden border-amber-200 bg-gradient-to-br from-amber-50 to-amber-100 dark:border-amber-900/30 dark:from-amber-950/30 dark:to-amber-900/20">
                <CardContent className="flex flex-col items-center justify-center gap-2 py-6">
                  <div className="text-3xl font-black text-amber-700 dark:text-amber-300">{stats.noShows}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">No-Shows</div>
                </CardContent>
              </Card>
              
              <Card className="overflow-hidden border-red-200 bg-gradient-to-br from-red-50 to-red-100 dark:border-red-900/30 dark:from-red-950/30 dark:to-red-900/20">
                <CardContent className="flex flex-col items-center justify-center gap-2 py-6">
                  <div className="text-3xl font-black text-red-700 dark:text-red-300">{stats.canceled}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400">Canceled</div>
                </CardContent>
              </Card>
            </div>

            {/* Campus Load */}
            {deptLoads.length > 0 && (
              <Card className="overflow-hidden border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900">
                <CardHeader className="border-b border-slate-100 dark:border-slate-800">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <svg className="h-5 w-5 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h4l3 8 4-16 3 8h4" />
                    </svg>
                    Campus Load Right Now
                  </CardTitle>
                  <CardDescription className="text-xs">Real-time queue status across departments</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 p-5">
                  {deptLoads.map((d) => {
                    const colors = {
                      high: "bg-red-50 border-red-200 text-red-700 dark:bg-red-950/20 dark:border-red-900/30 dark:text-red-300",
                      medium: "bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/20 dark:border-amber-900/30 dark:text-amber-300",
                      low: "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/20 dark:border-emerald-900/30 dark:text-emerald-300",
                    };
                    const dotColors = {
                      high: "bg-red-500",
                      medium: "bg-amber-500",
                      low: "bg-emerald-500",
                    };
                    return (
                      <div key={d.id} className={`flex items-center justify-between rounded-xl border p-3 ${colors[d.level]}`}>
                        <div className="flex items-center gap-3">
                          <span className={`h-2.5 w-2.5 rounded-full ${dotColors[d.level]}`} />
                          <span className="font-semibold">{d.name}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="rounded-full bg-white/70 px-2 py-0.5 font-medium uppercase tracking-wide dark:bg-slate-900/50">
                            {d.level}
                          </span>
                          <span className="opacity-80">{d.count} waiting</span>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* Recent Tickets */}
            <StudentDashboardClient initialTickets={recentTickets} />
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Credits Card - Featured */}
            <Card className="overflow-hidden border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-indigo-50 shadow-lg dark:border-indigo-900/30 dark:from-indigo-950/30 dark:via-slate-900 dark:to-indigo-950/30">
              <CardHeader className="border-b border-indigo-100 dark:border-indigo-900/30">
                <CardTitle className="flex items-center justify-between text-base">
                  <span className="flex items-center gap-2">
                    <svg className="h-5 w-5 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Daily Credits
                  </span>
                  <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-[10px] font-bold text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                    {currentUser.queue_credits} / 10
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-5xl font-black text-slate-900 dark:text-slate-50">{currentUser.queue_credits}</div>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">credits remaining</p>
                  </div>
                  <div className="relative h-24 w-24">
                    <svg className="h-24 w-24 -rotate-90">
                      <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" className="text-slate-200 dark:text-slate-700" fill="none" />
                      <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" className="text-indigo-500" fill="none" strokeDasharray={`${(currentUser.queue_credits / 10) * 251} 251`} strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        {Math.round((currentUser.queue_credits / 10) * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Weekly Insights */}
            <Card className="overflow-hidden border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900">
              <CardHeader className="border-b border-slate-100 dark:border-slate-800">
                <CardTitle className="flex items-center gap-2 text-base">
                  <svg className="h-5 w-5 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  Weekly Insights
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5">
                <div className="rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 p-4 dark:from-blue-950/30 dark:to-indigo-950/30">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-blue-600 dark:text-blue-400">This Week</p>
                  <p className="mt-1 text-3xl font-black text-slate-900 dark:text-slate-50">{insights.weeklyTickets}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">queues joined</p>
                </div>
                <div className="rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 p-4 dark:from-purple-950/30 dark:to-pink-950/30">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-purple-600 dark:text-purple-400">Most Visited</p>
                  <p className="mt-1 text-base font-bold text-slate-900 dark:text-slate-50">{insights.favoriteLocation}</p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">department</p>
                </div>
              </CardContent>
            </Card>

            {/* How Credits Work */}
            <Card className="overflow-hidden border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900">
              <CardHeader className="border-b border-slate-100 dark:border-slate-800">
                <CardTitle className="flex items-center gap-2 text-base">
                  <svg className="h-5 w-5 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  How Credits Work
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start gap-3 rounded-xl bg-indigo-50 p-3 dark:bg-indigo-950/30">
                  <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white dark:bg-indigo-500">
                    10
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    You receive <span className="font-semibold text-slate-900 dark:text-slate-100">10 credits</span> every day to join queues.
                  </p>
                </div>
                <div className="flex items-start gap-3 rounded-xl bg-purple-50 p-3 dark:bg-purple-950/30">
                  <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-purple-600 text-xs font-bold text-white dark:bg-purple-500">
                    1x
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    Each queue consumes <span className="font-semibold text-slate-900 dark:text-slate-100">1 credit</span>, regardless of service.
                  </p>
                </div>
                <div className="flex items-start gap-3 rounded-xl bg-blue-50 p-3 dark:bg-blue-950/30">
                  <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white dark:bg-blue-500">
                    QR
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    Tickets are <span className="font-semibold text-slate-900 dark:text-slate-100">virtual</span>. Present your code at the counter.
                  </p>
                </div>
                <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-3 dark:bg-amber-950/30">
                  <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-amber-600 text-xs font-bold text-white dark:bg-amber-500">
                    !
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    Frequent no-shows may lead to <span className="font-semibold text-slate-900 dark:text-slate-100">suspension</span>.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}