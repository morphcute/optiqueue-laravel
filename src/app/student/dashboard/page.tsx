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
import { Zap, LogOut, LayoutDashboard, Sparkles, Clock, Calendar, AlertCircle } from "lucide-react";
import { DashboardLoader } from "@/components/dashboard-loader";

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
  const updatedTickets = await Promise.all(
    tickets.map(async (t, index) => {
      if (index < 10) {
        try {
          const result = await updateTicketStatus(t.id);
          if (result) {
            return { 
              ...t, 
              status: result.status,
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
    <DashboardLoader>
      <div className="min-h-screen bg-background">
        <Toaster position="top-center" />
        <ChatSupport />

        {/* Header */}
        <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/20">
                <LayoutDashboard className="h-5 w-5" />
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-bold leading-none">OptiQueue</p>
                <p className="text-[10px] font-medium text-muted-foreground">Student Portal</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <NotificationBell />
              <ThemeToggle />
              <form action={async () => {
                "use server";
                await logoutAction(currentUser.UserID);
              }}>
                <Button variant="ghost" size="icon" className="h-9 w-9" type="submit">
                  <LogOut className="h-4 w-4 text-muted-foreground" />
                </Button>
              </form>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto max-w-[1400px] px-3 py-6 sm:px-6 lg:px-8">
          
          {/* Welcome Section - Compact & Modern */}
          <div className="mb-8 rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <div className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-medium text-primary">
                  <Calendar className="mr-1.5 h-3 w-3" />
                  {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                </div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {greeting()}, <span className="text-primary">{currentUser.Name.split(" ")[0]}</span>
                </h1>
                <p className="text-sm text-muted-foreground">
                  Track your queues, manage tickets, and check department loads.
                </p>
              </div>
              <div className="flex-shrink-0">
                 <CreditResetCountdown />
              </div>
            </div>
          </div>

          {/* Suspension Alert */}
          {isSuspended && (
            <div className="mb-8 rounded-2xl border border-destructive/20 bg-destructive/5 p-4 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-semibold text-destructive">Account Suspended</h3>
                  <p className="text-sm text-destructive/80">
                    {currentUser.suspension_reason || "Your account has been temporarily suspended."}
                  </p>
                  <p className="text-xs font-medium text-destructive">
                    Ends: {currentUser.suspended_until?.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Grid Layout */}
          <div className="grid gap-8 lg:grid-cols-[1fr_350px]">
            {/* Left Column */}
            <div className="space-y-8">
              
              {/* Join Queue Card */}
              {currentUser.queue_credits > 0 || isSuspended ? (
                <Card className="overflow-hidden border-primary/10 bg-gradient-to-br from-primary/5 via-background to-background shadow-md">
                  <CardHeader className="border-b bg-muted/20 px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <Sparkles className="h-5 w-5" />
                        </div>
                        <div>
                          <CardTitle className="text-base font-semibold">Join a Queue</CardTitle>
                          <CardDescription className="text-xs">Select service to get ticket</CardDescription>
                        </div>
                      </div>
                      <a href="/public-queue">
                        <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs">
                          Live Queue
                          <Clock className="h-3 w-3" />
                        </Button>
                      </a>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6">
                    <VirtualQueue 
                      userId={currentUser.UserID} 
                      availableCredits={currentUser.queue_credits} 
                      isSuspended={isSuspended}
                      suspendedUntil={currentUser.suspended_until}
                    />
                  </CardContent>
                </Card>
              ) : (
                <Card className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                    <Clock className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">No Credits Remaining</h3>
                  <p className="max-w-xs text-sm text-muted-foreground">
                    Credits refresh daily at midnight.
                  </p>
                </Card>
              )}

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Card className="flex flex-col items-center justify-center p-6 shadow-sm hover:bg-muted/50 transition-colors">
                  <div className="text-2xl font-bold sm:text-3xl">{stats.total}</div>
                  <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Total</div>
                </Card>
                <Card className="flex flex-col items-center justify-center p-6 shadow-sm hover:bg-muted/50 transition-colors">
                  <div className="text-2xl font-bold sm:text-3xl text-blue-600 dark:text-blue-400">{stats.completed}</div>
                  <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Completed</div>
                </Card>
                <Card className="flex flex-col items-center justify-center p-6 shadow-sm hover:bg-muted/50 transition-colors">
                  <div className="text-2xl font-bold sm:text-3xl text-amber-600 dark:text-amber-400">{stats.noShows}</div>
                  <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">No-Show</div>
                </Card>
                <Card className="flex flex-col items-center justify-center p-6 shadow-sm hover:bg-muted/50 transition-colors">
                  <div className="text-2xl font-bold sm:text-3xl text-red-600 dark:text-red-400">{stats.canceled}</div>
                  <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Canceled</div>
                </Card>
              </div>

              {/* Campus Load & Recent Tickets */}
              <DepartmentLoadCard deptLoads={deptLoads} />
              <RecentTicketsCard tickets={recentTickets} />
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Credits Card */}
              <Card className="relative overflow-hidden border-primary/20 bg-primary/5 shadow-md">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm font-medium text-primary">
                    <Zap className="h-4 w-4" />
                    Daily Credits
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-4xl font-bold tracking-tight">{currentUser.queue_credits}</div>
                      <p className="text-xs text-muted-foreground">remaining today</p>
                    </div>
                    <div className="h-12 w-12">
                      <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                        <path className="text-primary/10" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" />
                        <path className="text-primary" strokeDasharray={`${(currentUser.queue_credits / 5) * 100}, 100`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" />
                      </svg>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Insights */}
              <QueueInsights insights={insights} />

              {/* Info Card */}
              <Card className="bg-muted/30">
                <CardHeader className="pb-3">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    System Rules
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-muted-foreground">
                  <p>• Credits refresh daily at midnight.</p>
                  <p>• 1 Queue = 1 Credit.</p>
                  <p>• Missing your turn marks you as No-Show.</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </DashboardLoader>
  );
}