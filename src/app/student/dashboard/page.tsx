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

export default async function StudentDashboard() {
  const user = await getCurrentUser();
  const recentTickets = await getStudentTickets(user.UserID);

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
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-500/30">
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
              <p className="text-sm font-semibold tracking-tight">OptiQueue</p>
              <p className="text-[11px] text-slate-400">Student Portal</p>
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
              className="h-9 w-9 rounded-full border border-slate-700/70 bg-slate-900/60 text-slate-200 hover:bg-slate-800"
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
      <main className="mx-auto flex max-w-6xl flex-col gap-4 px-4 pb-8 pt-4 sm:px-6 lg:px-8 lg:pb-10 lg:pt-6">
        {/* Welcome + primary row */}
        <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-blue-400">
              Dashboard
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Welcome back, {user.Name}! 👋
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Join campus queues virtually and track your activity in real time.
            </p>
          </div>

          <div className="mt-2 flex w-full flex-wrap gap-2 text-xs text-slate-400 sm:w-auto sm:justify-end">
            <div className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/70 px-3 py-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Credits reset in</span>
              <span className="font-medium text-slate-100">
                {hoursUntilReset}h {minutesUntilReset}m
              </span>
            </div>
          </div>
        </section>

        {/* Main 2-column layout */}
        <section className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] xl:gap-5">
          {/* Left column */}
          <div className="space-y-4">
            {/* Suspension Warning */}
            {isSuspended && (
              <Card className="border-red-500/40 bg-gradient-to-r from-red-950/90 via-red-950/80 to-slate-950/80">
                <CardContent className="pt-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-red-600/20 text-red-400">
                      <svg
                        className="h-5 w-5"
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
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-red-200">
                        Account Suspended
                      </h3>
                      <p className="text-xs text-red-200/80">
                        {user.suspension_reason ||
                          "Your account has been temporarily suspended due to policy violations."}
                      </p>
                      <p className="text-[11px] text-red-300/80">
                        Suspension ends:{" "}
                        {user.suspended_until?.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Virtual queue / locked */}
            {!isSuspended && user.queue_credits > 0 ? (
              <Card className="border-slate-800/80 bg-slate-900/70 shadow-xl shadow-slate-950/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold">
                    Join a Queue
                  </CardTitle>
                  <CardDescription className="text-[13px] text-slate-400">
                    Choose a department and service to generate your virtual
                    ticket.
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
              <Card className="border-slate-800/80 bg-slate-900/70 shadow-xl shadow-slate-950/60">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-semibold">
                    Join a Queue
                  </CardTitle>
                  <CardDescription className="text-[13px] text-slate-400">
                    Virtual queuing service
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center gap-3 py-5">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-800">
                      <svg
                        className="h-7 w-7 text-slate-400"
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
                    <div className="space-y-1 text-center">
                      <h3 className="text-sm font-semibold">
                        {isSuspended ? "Account Suspended" : "No Credits Left"}
                      </h3>
                      <p className="max-w-md text-xs text-slate-400">
                        {isSuspended
                          ? "Your account is currently suspended. Please contact support for assistance."
                          : "You have used all your queue credits for today. Credits will refresh automatically at midnight."}
                      </p>
                    </div>
                    <Button
                      disabled
                      variant="secondary"
                      size="sm"
                      className="mt-1 w-full cursor-not-allowed border border-slate-700 bg-slate-800/70 text-slate-300"
                    >
                      Queue Access Locked
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right column */}
          <div className="flex flex-col gap-4">
            {/* Credits */}
            <Card className="border-slate-800/80 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-sm font-semibold">
                  <span className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
                      <svg
                        className="h-3.5 w-3.5"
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
                  <span className="text-[11px] font-medium text-slate-400">
                    10 / day
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-1">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-4xl font-semibold leading-tight">
                      {user.queue_credits}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">credits left</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Used today:{" "}
                      <span className="font-medium text-slate-200">
                        {10 - user.queue_credits} / 10
                      </span>
                    </p>
                  </div>
                  <div className="relative h-20 w-20">
                    <svg className="h-20 w-20 -rotate-90">
                      <circle
                        cx="40"
                        cy="40"
                        r="32"
                        stroke="currentColor"
                        strokeWidth="7"
                        className="text-slate-800"
                        fill="none"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r="32"
                        stroke="currentColor"
                        strokeWidth="7"
                        className="text-blue-500 transition-all duration-500"
                        fill="none"
                        strokeDasharray={`${
                          (user.queue_credits / 10) * 201
                        } 201`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xs font-semibold text-slate-100">
                        {Math.round((user.queue_credits / 10) * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <Card className="border-emerald-500/20 bg-slate-900/80">
                <CardContent className="flex flex-col gap-1 py-3">
                  <span className="text-[11px] uppercase tracking-[0.14em] text-emerald-400">
                    Total Queues
                  </span>
                  <span className="text-xl font-semibold">
                    {user.total_queues_created}
                  </span>
                </CardContent>
              </Card>
              <Card className="border-amber-500/20 bg-slate-900/80">
                <CardContent className="flex flex-col gap-1 py-3">
                  <span className="text-[11px] uppercase tracking-[0.14em] text-amber-400">
                    No-Shows
                  </span>
                  <span className="text-xl font-semibold">
                    {user.total_no_shows}
                  </span>
                </CardContent>
              </Card>
              <Card className="border-red-500/20 bg-slate-900/80">
                <CardContent className="flex flex-col gap-1 py-3">
                  <span className="text-[11px] uppercase tracking-[0.14em] text-red-400">
                    Canceled
                  </span>
                  <span className="text-xl font-semibold">
                    {user.total_canceled}
                  </span>
                </CardContent>
              </Card>
            </div>

            {/* How credits work */}
            <Card className="border-slate-800/80 bg-slate-900/80">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">
                  How Credits Work
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs text-slate-300">
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 h-4 w-4 rounded-full bg-blue-600/20 text-blue-400">
                    <span className="flex h-4 w-4 items-center justify-center text-[10px]">
                      10
                    </span>
                  </span>
                  <p>
                    You receive <strong>10 credits</strong> every day to join
                    queues across all departments.
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 h-4 w-4 rounded-full bg-blue-600/20 text-blue-400">
                    <span className="flex h-4 w-4 items-center justify-center text-[10px]">
                      1x
                    </span>
                  </span>
                  <p>
                    Each queue you join consumes <strong>1 credit</strong>,
                    regardless of department or service.
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 h-4 w-4 rounded-full bg-blue-600/20 text-blue-400">
                    <span className="flex h-4 w-4 items-center justify-center text-[10px]">
                      QR
                    </span>
                  </span>
                  <p>
                    Tickets are <strong>virtual</strong>. Just present your code
                    at the counter—no printing required.
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 h-4 w-4 rounded-full bg-amber-500/20 text-amber-400">
                    <span className="flex h-4 w-4 items-center justify-center text-[10px]">
                      !
                    </span>
                  </span>
                  <p>
                    Frequent no-shows may lead to <strong>suspension</strong> of
                    your queue access.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Recent Tickets (clickable + dialog handled in client component) */}
            {recentTickets.length > 0 && (
              <RecentTicketsCard
                tickets={recentTickets.map((t) => ({
                  id: t.id,
                  ticketNumber: t.ticketNumber,
                  serviceName: t.serviceName,
                  departmentName: t.departmentName,
                  createdAt: t.createdAt.toISOString(),
                }))}
              />
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
