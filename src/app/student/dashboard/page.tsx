// src/app/student/dashboard/page.tsx
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { cookies } from "next/headers";
import { logoutAction } from "@/app/actions/logout";
import { VirtualQueue } from "@/components/student/virtual-queue";
import { Toaster } from "react-hot-toast";
import { RecentTicketsCard } from "@/components/student/recent-tickets-card";

export const metadata: Metadata = {
  title: "Student Dashboard | OptiQueue",
};

export const dynamic = "force-dynamic";

// Get current user from session
async function getCurrentUser() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("session_token");

  if (!sessionCookie) {
    redirect("/");
  }

  const session = await prisma.session.findUnique({
    where: { session_token: sessionCookie.value },
    include: { user: true },
  });

  if (!session || session.expires_at < new Date()) {
    redirect("/");
  }

  // Only students can access this page
  if (session.user.Role !== "Student") {
    redirect("/dashboard");
  }

  return session.user;
}

// Fetch recent tickets for this student
async function getStudentTickets(userId: number) {
  const tickets = await prisma.studentTicket.findMany({
    where: { userId },
    include: {
      queue: {
        select: {
          Called: true,
          Missed: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return tickets;
}

// NEW: Get queue statistics for insights
async function getQueueInsights(userId: number) {
  const now = new Date();
  const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
  
  const weeklyTickets = await prisma.studentTicket.count({
    where: {
      userId,
      createdAt: { gte: startOfWeek },
    },
  });

  // Get most used department
  const departmentStats = await prisma.studentTicket.groupBy({
    by: ['departmentName'],
    where: { userId },
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } },
    take: 1,
  });

  return {
    weeklyTickets,
    favoriteLocation: departmentStats[0]?.departmentName || "N/A",
  };
}

export default async function StudentDashboard() {
  const user = await getCurrentUser();
  const recentTickets = await getStudentTickets(user.UserID);
  const insights = await getQueueInsights(user.UserID);

  // Check if user is suspended
  const isSuspended =
    user.is_suspended &&
    user.suspended_until &&
    user.suspended_until > new Date();

  // Calculate credits reset time (next day at midnight)
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);

  const diffMs = tomorrow.getTime() - now.getTime();
  const hoursUntilReset = Math.floor(diffMs / (1000 * 60 * 60));
  const minutesUntilReset = Math.floor(
    (diffMs % (1000 * 60 * 60)) / (1000 * 60),
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-50">
      <Toaster position="top-center" />

      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 shadow-lg shadow-blue-500/30">
              <svg
                className="h-5 w-5 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
            </div>
            <div className="leading-tight">
              <p className="text-base font-bold tracking-tight">OptiQueue</p>
              <p className="text-xs text-slate-400">Student Portal</p>
            </div>
          </div>

          <form
            action={async () => {
              "use server";
              await logoutAction(user.UserID);
            }}
          >
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 rounded-xl border border-slate-700/70 bg-slate-900/60 text-slate-200 transition-all hover:bg-slate-800 hover:border-slate-600"
              type="submit"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
            </Button>
          </form>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
        {/* Welcome Section */}
        <section className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              Dashboard
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome back, {user.Name}! 👋
            </h1>
            <p className="text-base text-slate-400">
              Join campus queues virtually and track your activity in real time.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 px-5 py-3 backdrop-blur">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
              <span className="text-sm text-slate-300">Credits reset in</span>
            </div>
            <span className="text-lg font-bold text-slate-100">
              {hoursUntilReset}h {minutesUntilReset}m
            </span>
          </div>
        </section>

        {/* Suspension Warning */}
        {isSuspended && (
          <Card className="mb-6 border-red-500/40 bg-gradient-to-r from-red-950/90 via-red-950/80 to-slate-950/80">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-red-600/20 text-red-400">
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                </div>
                <div className="space-y-2">
                  <h3 className="text-base font-semibold text-red-200">
                    Account Suspended
                  </h3>
                  <p className="text-sm text-red-200/80">
                    {user.suspension_reason ||
                      "Your account has been temporarily suspended due to policy violations."}
                  </p>
                  <p className="text-xs text-red-300/80">
                    Suspension ends: {user.suspended_until?.toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main 2-column layout */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] xl:gap-8">
          {/* Left column */}
          <div className="space-y-6">
            {/* Quick Queue Status Banner */}
            <Card className="border-blue-500/20 bg-gradient-to-br from-blue-950/40 via-slate-900/80 to-slate-950/80">
              <CardContent className="py-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600/20">
                      <svg className="h-6 w-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-200">Queue Status</p>
                      <p className="text-xs text-slate-400">Real-time department availability</p>
                    </div>
                  </div>
                  <a href="/public-queue">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-blue-400 hover:bg-blue-600/10 hover:text-blue-300"
                    >
                      View All
                      <svg className="ml-1 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </Button>
                  </a>
                </div>
              </CardContent>
            </Card>

            {/* Virtual queue / locked */}
            {!isSuspended && user.queue_credits > 0 ? (
              <Card className="border-slate-800/80 bg-slate-900/70 shadow-2xl shadow-slate-950/60">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold">
                    Join a Queue
                  </CardTitle>
                  <CardDescription className="text-sm text-slate-400">
                    Choose a department and service to generate your virtual ticket.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <VirtualQueue
                    userId={user.UserID}
                    availableCredits={user.queue_credits}
                  />
                </CardContent>
              </Card>
            ) : (
              <Card className="border-slate-800/80 bg-slate-900/70 shadow-2xl shadow-slate-950/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg font-semibold">
                    Join a Queue
                  </CardTitle>
                  <CardDescription className="text-sm text-slate-400">
                    Virtual queuing service
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center gap-4 py-8">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800">
                      <svg
                        className="h-8 w-8 text-slate-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                    </div>
                    <div className="space-y-2 text-center">
                      <h3 className="text-base font-semibold">
                        {isSuspended ? "Account Suspended" : "No Credits Left"}
                      </h3>
                      <p className="max-w-md text-sm text-slate-400">
                        {isSuspended
                          ? "Your account is currently suspended. Please contact support for assistance."
                          : "You have used all your queue credits for today. Credits will refresh automatically at midnight."}
                      </p>
                    </div>
                    <Button
                      disabled
                      variant="secondary"
                      size="sm"
                      className="mt-2 w-full cursor-not-allowed border border-slate-700 bg-slate-800/70 text-slate-300"
                    >
                      Queue Access Locked
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* NEW: Weekly Insights Card */}
            <Card className="border-slate-800/80 bg-slate-900/70">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <svg className="h-5 w-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  Your Weekly Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-slate-800/50 p-4">
                    <p className="text-xs text-slate-400">This Week</p>
                    <p className="mt-1 text-2xl font-bold">{insights.weeklyTickets}</p>
                    <p className="mt-1 text-xs text-slate-500">queues joined</p>
                  </div>
                  <div className="rounded-xl bg-slate-800/50 p-4">
                    <p className="text-xs text-slate-400">Most Visited</p>
                    <p className="mt-1 text-sm font-semibold text-slate-200">{insights.favoriteLocation}</p>
                    <p className="mt-1 text-xs text-slate-500">department</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right column */}
          <div className="flex flex-col gap-6">
            {/* Credits */}
            <Card className="border-slate-800/80 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-base font-semibold">
                  <span className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </span>
                    Daily Credits
                  </span>
                  <span className="text-xs font-medium text-slate-400">
                    10 / day
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex items-center justify-between gap-6">
                  <div>
                    <div className="text-5xl font-bold leading-tight">
                      {user.queue_credits}
                    </div>
                    <p className="mt-2 text-sm text-slate-400">credits left</p>
                    <p className="mt-1.5 text-xs text-slate-500">
                      Used today:{" "}
                      <span className="font-semibold text-slate-200">
                        {10 - user.queue_credits} / 10
                      </span>
                    </p>
                  </div>
                  <div className="relative h-24 w-24">
                    <svg className="h-24 w-24 -rotate-90">
                      <circle
                        cx="48"
                        cy="48"
                        r="38"
                        stroke="currentColor"
                        strokeWidth="8"
                        className="text-slate-800"
                        fill="none"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r="38"
                        stroke="currentColor"
                        strokeWidth="8"
                        className="text-blue-500 transition-all duration-500"
                        fill="none"
                        strokeDasharray={`${
                          (user.queue_credits / 10) * 238.76
                        } 238.76`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-sm font-bold text-slate-100">
                        {Math.round((user.queue_credits / 10) * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3">
              <Card className="border-emerald-500/20 bg-slate-900/80">
                <CardContent className="flex flex-col gap-1.5 py-4">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                    Total
                  </span>
                  <span className="text-2xl font-bold">
                    {user.total_queues_created}
                  </span>
                </CardContent>
              </Card>
              <Card className="border-amber-500/20 bg-slate-900/80">
                <CardContent className="flex flex-col gap-1.5 py-4">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                    No-Shows
                  </span>
                  <span className="text-2xl font-bold">
                    {user.total_no_shows}
                  </span>
                </CardContent>
              </Card>
              <Card className="border-red-500/20 bg-slate-900/80">
                <CardContent className="flex flex-col gap-1.5 py-4">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-red-400">
                    Canceled
                  </span>
                  <span className="text-2xl font-bold">
                    {user.total_canceled}
                  </span>
                </CardContent>
              </Card>
            </div>

            {/* How credits work */}
            <Card className="border-slate-800/80 bg-slate-900/80">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">
                  How Credits Work
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-slate-300">
                <div className="flex items-start gap-3">
                  <span className="mt-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-[11px] font-semibold text-blue-400">
                    10
                  </span>
                  <p>
                    You receive <strong className="text-slate-100">10 credits</strong> every day to join
                    queues across all departments.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="mt-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-[11px] font-semibold text-blue-400">
                    1x
                  </span>
                  <p>
                    Each queue you join consumes <strong className="text-slate-100">1 credit</strong>,
                    regardless of department or service.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="mt-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-[11px] font-semibold text-blue-400">
                    QR
                  </span>
                  <p>
                    Tickets are <strong className="text-slate-100">virtual</strong>. Just present your code
                    at the counter—no printing required.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="mt-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-[11px] font-semibold text-amber-400">
                    !
                  </span>
                  <p>
                    Frequent no-shows may lead to <strong className="text-slate-100">suspension</strong> of
                    your queue access.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Recent Tickets */}
            {recentTickets.length > 0 && (
              <RecentTicketsCard
                tickets={recentTickets.map((t) => ({
                  id: t.id,
                  ticketNumber: t.ticketNumber,
                  serviceName: t.serviceName,
                  departmentName: t.departmentName,
                  createdAt: t.createdAt.toISOString(),
                  status: "waiting",
                }))}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}