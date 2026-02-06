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
import { RecentTicketsCard } from "@/components/student/recent-tickets-card";
import { NotificationBell } from "@/components/student/notification-bell";
import { QueueInsights } from "@/components/student/queue-insights";
import { DepartmentLoadCard } from "@/components/student/department-load";
import { Zap, LogOut, LayoutDashboard, Sparkles } from "lucide-react";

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

import { updateTicketStatus } from "@/lib/queue-status";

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

  // Update status for recent tickets (top 10) to ensure consistency on page load
  // This fixes the issue where tickets show "completed" incorrectly until client-side polling kicks in
  const updatedTickets = await Promise.all(
    tickets.map(async (t, index) => {
      // Only check status for the most recent 10 tickets to save performance
      if (index < 10) {
        try {
          const result = await updateTicketStatus(t.id);
          if (result) {
            // Return updated ticket object
            return { 
              ...t, 
              status: result.status,
              // Note: waiting count is not exactly position, but for UI display purposes 
              // position usually implies "people ahead" or "queue position".
              // The API returns 'waiting' which is count ahead.
              waiting: result.waiting 
            };
          }
        } catch (e) {
          console.error(`Failed to update ticket ${t.id} status during SSR`, e);
        }
      }
      return t;
    })
  );

  return updatedTickets;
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
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const rows = await prisma.queue.groupBy({
    by: ["ServiceID"],
    where: { 
      Called: 0, 
      Missed: 0,
      CreatedDateTime: {
        gte: startOfDay
      }
    },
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
      position: t.position,
      waiting: (t as any).waiting,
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
    (currentUser.is_suspended &&
    currentUser.suspended_until &&
    currentUser.suspended_until > new Date()) ?? false;

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-50 to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      <Toaster position="top-center" />
      <ChatSupport />

      {/* Modern Glass Header */}
      <header className="sticky top-0 z-50 border-b border-slate-200/50 bg-white/80 backdrop-blur-2xl dark:border-slate-800/50 dark:bg-slate-950/80">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/20 ring-1 ring-white/20">
              <LayoutDashboard className="h-5 w-5 text-white" />
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-50 leading-none">OptiQueue</p>
              <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Student Portal</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <NotificationBell />
            <ThemeToggle />
            <form action={async () => {
              "use server";
              await logoutAction(currentUser.UserID);
            }}>
              <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800" type="submit">
                <LogOut className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              </Button>
            </form>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-[1400px] px-3 py-4 sm:px-6 sm:py-8 lg:px-8">
        {/* Welcome Section - Dynamic & Personal */}
        <div className="mb-6 sm:mb-8 relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-indigo-600 to-purple-600 p-5 sm:p-10 shadow-xl sm:shadow-2xl">
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-20" />
          <div className="absolute -right-20 -top-20 h-40 w-40 sm:h-64 sm:w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -left-20 -bottom-20 h-40 w-40 sm:h-64 sm:w-64 rounded-full bg-white/10 blur-3xl" />
          
          <div className="relative flex flex-col gap-4 sm:gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-medium text-white backdrop-blur-md">
                <Sparkles className="mr-1.5 h-3 w-3 sm:h-3.5 sm:w-3.5" />
                {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </div>
              <h1 className="text-2xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
                {greeting()}, <span className="opacity-90">{currentUser.Name.split(" ")[0]}</span>
              </h1>
              <p className="max-w-xl text-indigo-100 text-xs sm:text-base leading-relaxed">
                Welcome to your dashboard. Check queue status, join virtual lines, and manage your tickets efficiently.
              </p>
            </div>
            <div className="flex-shrink-0 rounded-xl sm:rounded-2xl bg-white/10 p-3 sm:p-4 backdrop-blur-md ring-1 ring-white/20 w-fit">
              <CreditResetCountdown />
            </div>
          </div>
        </div>

        {/* Suspension Warning */}
        {isSuspended && (
          <div className="mb-6 sm:mb-8 flex items-start gap-3 sm:gap-4 rounded-xl sm:rounded-2xl border border-red-200 bg-red-50 p-4 sm:p-6 dark:border-red-900/30 dark:bg-red-950/20 shadow-sm">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-red-100 dark:bg-red-900/40">
              <svg className="h-5 w-5 sm:h-6 sm:w-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="flex-1 space-y-1 sm:space-y-2">
              <h3 className="text-base sm:text-lg font-bold text-red-900 dark:text-red-100">Account Suspended</h3>
              <p className="text-xs sm:text-sm text-red-800 dark:text-red-200 leading-relaxed">
                {currentUser.suspension_reason || "Your account has been temporarily suspended due to policy violations. You cannot join new queues at this time."}
              </p>
              <div className="inline-flex items-center rounded-lg bg-red-100 px-2 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs font-bold text-red-700 dark:bg-red-900/40 dark:text-red-300">
                Suspension ends: {currentUser.suspended_until?.toLocaleString()}
              </div>
            </div>
          </div>
        )}

        {/* Main Grid Layout */}
        <div className="grid gap-4 sm:gap-8 lg:grid-cols-[1fr_380px]">
          {/* Left Column - Main Content */}
          <div className="space-y-4 sm:space-y-8">
            {/* Hero Action Card - Join Queue */}
            {currentUser.queue_credits > 0 || isSuspended ? (
              <Card className="overflow-hidden border-indigo-200 bg-gradient-to-br from-indigo-50/50 via-white to-purple-50/50 shadow-xl dark:border-indigo-900/30 dark:from-indigo-950/30 dark:via-slate-900 dark:to-purple-950/30">
                <CardHeader className="border-b border-indigo-100/50 bg-white/50 backdrop-blur-sm dark:border-indigo-900/30 dark:bg-slate-900/50 px-4 py-4 sm:px-6 sm:py-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30">
                        <Sparkles className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <CardTitle className="text-lg font-bold bg-gradient-to-r from-indigo-700 to-purple-600 bg-clip-text text-transparent dark:from-indigo-300 dark:to-purple-300">
                          Join a Queue
                        </CardTitle>
                        <CardDescription className="text-xs font-medium">Select department and service to get your ticket</CardDescription>
                      </div>
                    </div>
                    <a href="/public-queue">
                      <Button variant="ghost" size="sm" className="gap-2 rounded-xl text-xs font-semibold hover:bg-white/50 dark:hover:bg-slate-800/50">
                        View Live Queue
                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </Button>
                    </a>
                  </div>
                </CardHeader>
                <CardContent className="p-6 sm:p-8">
                  <VirtualQueue 
                    userId={currentUser.UserID} 
                    availableCredits={currentUser.queue_credits} 
                    isSuspended={isSuspended}
                    suspendedUntil={currentUser.suspended_until}
                  />
                </CardContent>
              </Card>
            ) : (
              <Card className="overflow-hidden border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
                <CardContent className="flex flex-col items-center gap-6 py-16 text-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-100 dark:bg-slate-800">
                    <svg className="h-10 w-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <div className="space-y-2 max-w-md">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                      No Credits Left
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      You have used all your queue credits for today. Credits will refresh automatically at midnight.
                    </p>
                  </div>
                  <Button disabled variant="outline" className="rounded-xl h-12 px-8">
                    Queue Access Locked
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Card className="group overflow-hidden border-emerald-200 bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:border-emerald-900/30 dark:from-emerald-950/30 dark:to-emerald-900/10 transition-all hover:shadow-md hover:-translate-y-1">
                <CardContent className="flex flex-col items-center justify-center gap-2 py-6">
                  <div className="text-3xl font-black text-emerald-700 dark:text-emerald-300 group-hover:scale-110 transition-transform duration-300">{stats.total}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Total Queues</div>
                </CardContent>
              </Card>
              
              <Card className="group overflow-hidden border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100/50 dark:border-blue-900/30 dark:from-blue-950/30 dark:to-blue-900/10 transition-all hover:shadow-md hover:-translate-y-1">
                <CardContent className="flex flex-col items-center justify-center gap-2 py-6">
                  <div className="text-3xl font-black text-blue-700 dark:text-blue-300 group-hover:scale-110 transition-transform duration-300">{stats.completed}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Completed</div>
                </CardContent>
              </Card>
              
              <Card className="group overflow-hidden border-amber-200 bg-gradient-to-br from-amber-50 to-amber-100/50 dark:border-amber-900/30 dark:from-amber-950/30 dark:to-amber-900/10 transition-all hover:shadow-md hover:-translate-y-1">
                <CardContent className="flex flex-col items-center justify-center gap-2 py-6">
                  <div className="text-3xl font-black text-amber-700 dark:text-amber-300 group-hover:scale-110 transition-transform duration-300">{stats.noShows}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">No-Shows</div>
                </CardContent>
              </Card>
              
              <Card className="group overflow-hidden border-red-200 bg-gradient-to-br from-red-50 to-red-100/50 dark:border-red-900/30 dark:from-red-950/30 dark:to-red-900/10 transition-all hover:shadow-md hover:-translate-y-1">
                <CardContent className="flex flex-col items-center justify-center gap-2 py-6">
                  <div className="text-3xl font-black text-red-700 dark:text-red-300 group-hover:scale-110 transition-transform duration-300">{stats.canceled}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400">Canceled</div>
                </CardContent>
              </Card>
            </div>

            {/* Campus Load */}
            <DepartmentLoadCard deptLoads={deptLoads} />

            {/* Recent Tickets */}
            <RecentTicketsCard tickets={recentTickets} />
          </div>

          {/* Right Sidebar */}
          <div className="space-y-8">
            {/* Credits Card - Featured */}
            <Card className="relative overflow-hidden border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-indigo-50 shadow-xl dark:border-indigo-900/30 dark:from-indigo-950/30 dark:via-slate-900 dark:to-indigo-950/30">
              <div className="absolute top-0 right-0 -mr-16 -mt-16 h-48 w-48 rounded-full bg-indigo-500/10 blur-3xl" />
              
              <CardHeader className="border-b border-indigo-100 dark:border-indigo-900/30">
                <CardTitle className="flex items-center justify-between text-base">
                  <span className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                    Daily Credits
                  </span>
                  <span className="rounded-full bg-indigo-100 px-3 py-1 text-[10px] font-bold text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                    {currentUser.queue_credits} / 5
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-6xl font-black text-slate-900 dark:text-slate-50 tracking-tighter">{currentUser.queue_credits}</div>
                    <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-400">credits remaining</p>
                  </div>
                  <div className="relative h-28 w-28">
                    <svg className="h-28 w-28 -rotate-90">
                      <circle cx="56" cy="56" r="46" stroke="currentColor" strokeWidth="10" className="text-slate-100 dark:text-slate-800" fill="none" />
                      <circle cx="56" cy="56" r="46" stroke="currentColor" strokeWidth="10" className="text-indigo-600 dark:text-indigo-500" fill="none" strokeDasharray={`${(currentUser.queue_credits / 5) * 289} 289`} strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold text-slate-900 dark:text-slate-50">
                        {Math.round((currentUser.queue_credits / 5) * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Weekly Insights */}
            <QueueInsights insights={insights} />

            {/* How Credits Work */}
            <Card className="overflow-hidden border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900">
              <CardHeader className="border-b border-slate-100 dark:border-slate-800">
                <CardTitle className="flex items-center gap-2 text-base">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                    <svg className="h-4 w-4 text-slate-600 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  How Credits Work
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-6">
                <div className="flex items-start gap-4 rounded-xl bg-indigo-50 p-4 dark:bg-indigo-950/30">
                  <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white dark:bg-indigo-500">
                    5
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    You receive <span className="font-bold text-slate-900 dark:text-slate-100">5 credits</span> every day at midnight.
                  </p>
                </div>
                <div className="flex items-start gap-4 rounded-xl bg-purple-50 p-4 dark:bg-purple-950/30">
                  <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-purple-600 text-xs font-bold text-white dark:bg-purple-500">
                    1
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    Each queue joined consumes <span className="font-bold text-slate-900 dark:text-slate-100">1 credit</span>.
                  </p>
                </div>
                <div className="flex items-start gap-4 rounded-xl bg-blue-50 p-4 dark:bg-blue-950/30">
                  <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white dark:bg-blue-500">
                    <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    Unused credits do <span className="font-bold text-slate-900 dark:text-slate-100">not roll over</span> to the next day.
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
