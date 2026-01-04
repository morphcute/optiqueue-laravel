// src/app/student/dashboard/page.tsx
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { checkAndResetCredits } from "@/lib/reset-credits";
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
import { RecentTicketsCard } from "@/components/student/recent-tickets-card";
import { ChatSupport } from "@/components/student/chat-support";
import { auth } from "@/auth";

export const metadata: Metadata = {
  title: "Student Dashboard | OptiQueue",
};

export const dynamic = "force-dynamic";

// Get current user from NextAuth session
async function getCurrentUser() {
  const session = await auth();

  if (!session?.user?.email) {
    redirect("/");
  }

  const user = await prisma.user.findFirst({
    where: {
      Email: session.user.email,
      status: "Active",
    },
  });

  if (!user) {
    redirect("/");
  }

  // Only allow students here (case-insensitive)
  const normalizedRole = user.Role.toUpperCase();
  if (normalizedRole !== "STUDENT") {
    redirect("/dashboard");
  }

  return user;
}

// Fetch recent tickets for this student (include queue for prefix)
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

// Get queue statistics for insights (weekly)
async function getQueueInsights(userId: number) {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const weeklyTickets = await prisma.studentTicket.count({
    where: {
      userId,
      createdAt: { gte: startOfWeek },
    },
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

// Derive totals from student_tickets
async function getStudentStats(userId: number) {
  const [total, completed, noShows, canceled] = await Promise.all([
    prisma.studentTicket.count({
      where: { userId },
    }),
    prisma.studentTicket.count({
      where: { userId, status: "completed" },
    }),
    prisma.studentTicket.count({
      where: { userId, status: "no_show" },
    }),
    prisma.studentTicket.count({
      where: { userId, status: "canceled" },
    }),
  ]);

  return { total, completed, noShows, canceled };
}

export default async function StudentDashboard() {
  const user = await getCurrentUser();

  // Check and reset credits if needed
  const wasReset = await checkAndResetCredits(user.UserID);

  let currentUser = user;
  if (wasReset) {
    const refreshedUser = await prisma.user.findUnique({
      where: { UserID: user.UserID },
    });
    if (refreshedUser) currentUser = refreshedUser;
  }

  const [recentTickets, insights, stats] = await Promise.all([
    getStudentTickets(currentUser.UserID),
    getQueueInsights(currentUser.UserID),
    getStudentStats(currentUser.UserID),
  ]);

  const isSuspended =
    currentUser.is_suspended &&
    currentUser.suspended_until &&
    currentUser.suspended_until > new Date();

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
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-background text-foreground">
      <Toaster position="top-center" />

      {/* Chat Support - Floating Button */}
      <ChatSupport />

      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/20 shadow-lg shadow-primary/30">
              <svg
                className="h-5 w-5 text-primary-foreground"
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
              <p className="text-xs text-muted-foreground">Student Portal</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />

            <form
              action={async () => {
                "use server";
                await logoutAction(currentUser.UserID);
              }}
            >
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10 rounded-xl border-border bg-card text-foreground hover:bg-accent"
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
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-6 py-8 lg:px-8 lg:py-10">
        {/* Welcome Section */}
        <section className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Dashboard
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Welcome back, {currentUser.Name}! 👋
            </h1>
            <p className="text-base text-muted-foreground">
              Join campus queues virtually and track your activity in real time.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card/80 px-5 py-3 backdrop-blur">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
              <span className="text-sm text-muted-foreground">
                Credits reset in
              </span>
            </div>
            <span className="text-lg font-bold">
              {hoursUntilReset}h {minutesUntilReset}m
            </span>
          </div>
        </section>

        {/* Suspension Warning */}
        {isSuspended && (
          <Card className="mb-6 border-destructive/40 bg-destructive/10">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-destructive/20 text-destructive-foreground">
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
                  <h3 className="text-base font-semibold text-destructive-foreground">
                    Account Suspended
                  </h3>
                  <p className="text-sm text-destructive-foreground/80">
                    {currentUser.suspension_reason ||
                      "Your account has been temporarily suspended due to policy violations."}
                  </p>
                  <p className="text-xs text-destructive-foreground/70">
                    Suspension ends:{" "}
                    {currentUser.suspended_until?.toLocaleString()}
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
            {/* Queue Status Banner */}
            <Card className="border-primary/20 bg-gradient-to-br from-primary/10 via-card to-background">
              <CardContent className="py-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20">
                      <svg
                        className="h-6 w-6 text-primary"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 10V3L4 14h7v7l9-11h-7z"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        Queue Status
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Real-time department availability
                      </p>
                    </div>
                  </div>
                  <a href="/public-queue">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-primary hover:bg-primary/10 hover:text-primary"
                    >
                      View All
                      <svg
                        className="ml-1 h-4 w-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </Button>
                  </a>
                </div>
              </CardContent>
            </Card>

            {/* Virtual queue / locked */}
            {!isSuspended && currentUser.queue_credits > 0 ? (
              <Card className="border-border bg-card shadow-xl">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold">
                    Join a Queue
                  </CardTitle>
                  <CardDescription className="text-sm text-muted-foreground">
                    Choose a department and service to generate your virtual
                    ticket.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <VirtualQueue
                    userId={currentUser.UserID}
                    availableCredits={currentUser.queue_credits}
                  />
                </CardContent>
              </Card>
            ) : (
              <Card className="border-border bg-card shadow-xl">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg font-semibold">
                    Join a Queue
                  </CardTitle>
                  <CardDescription className="text-sm text-muted-foreground">
                    Virtual queuing service
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center gap-4 py-8">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
                      <svg
                        className="h-8 w-8 text-muted-foreground"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0 4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                    </div>
                    <div className="space-y-2 text-center">
                      <h3 className="text-base font-semibold">
                        {isSuspended ? "Account Suspended" : "No Credits Left"}
                      </h3>
                      <p className="max-w-md text-sm text-muted-foreground">
                        {isSuspended
                          ? "Your account is currently suspended. Please contact support for assistance."
                          : "You have used all your queue credits for today. Credits will refresh automatically at midnight."}
                      </p>
                    </div>
                    <Button
                      disabled
                      variant="outline"
                      size="sm"
                      className="mt-2 w-full cursor-not-allowed border-border bg-muted/60 text-muted-foreground"
                    >
                      Queue Access Locked
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Weekly Insights Card */}
            <Card className="border-border bg-card">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-base font-semibold">
                  <svg
                    className="h-5 w-5 text-purple-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                    />
                  </svg>
                  Your Weekly Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-muted p-4">
                    <p className="text-xs text-muted-foreground">This Week</p>
                    <p className="mt-1 text-2xl font-bold">
                      {insights.weeklyTickets}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      queues joined
                    </p>
                  </div>
                  <div className="rounded-xl bg-muted p-4">
                    <p className="text-xs text-muted-foreground">
                      Most Visited
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {insights.favoriteLocation}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      department
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right column */}
          <div className="flex flex-col gap-6">
            {/* Credits */}
            <Card className="border-border bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-base font-semibold">
                  <span className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary/20 text-primary">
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
                  <span className="text-xs font-medium text-muted-foreground">
                    10 / day
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex items-center justify-between gap-6">
                  <div>
                    <div className="text-5xl font-bold leading-tight">
                      {currentUser.queue_credits}
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                      credits left
                    </p>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Used today:{" "}
                      <span className="font-semibold text-foreground">
                        {10 - currentUser.queue_credits} / 10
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
                        className="text-muted"
                        fill="none"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r="38"
                        stroke="currentColor"
                        strokeWidth="8"
                        className="text-primary transition-all duration-500"
                        fill="none"
                        strokeDasharray={`${
                          (currentUser.queue_credits / 10) * 238.76
                        } 238.76`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-sm font-bold">
                        {Math.round(
                          (currentUser.queue_credits / 10) * 100,
                        )}
                        %
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Stats row with centered cards */}
            <div className="grid grid-cols-4 gap-3">
              <Card className="border-emerald-500/20 bg-card">
                <CardContent className="flex h-20 flex-col items-center justify-center gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-500">
                    Total
                  </span>
                  <span className="text-2xl font-bold">
                    {stats.total}
                  </span>
                </CardContent>
              </Card>

              <Card className="border-sky-500/20 bg-card">
                <CardContent className="flex h-20 flex-col items-center justify-center gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-500">
                    Completed
                  </span>
                  <span className="text-2xl font-bold">
                    {stats.completed}
                  </span>
                </CardContent>
              </Card>

              <Card className="border-amber-500/20 bg-card">
                <CardContent className="flex h-20 flex-col items-center justify-center gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-500">
                    No‑Shows
                  </span>
                  <span className="text-2xl font-bold">
                    {stats.noShows}
                  </span>
                </CardContent>
              </Card>

              <Card className="border-destructive/20 bg-card">
                <CardContent className="flex h-20 flex-col items-center justify-center gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-destructive">
                    Canceled
                  </span>
                  <span className="text-2xl font-bold">
                    {stats.canceled}
                  </span>
                </CardContent>
              </Card>
            </div>

            {/* How credits work */}
            <Card className="border-border bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">
                  How Credits Work
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-foreground">
                <div className="flex items-start gap-3">
                  <span className="mt-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-primary/20 text-[11px] font-semibold text-primary">
                    10
                  </span>
                  <p>
                    You receive{" "}
                    <strong className="text-foreground">10 credits</strong>{" "}
                    every day to join queues across all departments.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="mt-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-primary/20 text-[11px] font-semibold text-primary">
                    1x
                  </span>
                  <p>
                    Each queue you join consumes{" "}
                    <strong className="text-foreground">1 credit</strong>,
                    regardless of department or service.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="mt-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-primary/20 text-[11px] font-semibold text-primary">
                    QR
                  </span>
                  <p>
                    Tickets are{" "}
                    <strong className="text-foreground">virtual</strong>. Just
                    present your code at the counter—no printing required.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="mt-1 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-[11px] font-semibold text-amber-500">
                    !
                  </span>
                  <p>
                    Frequent no-shows may lead to{" "}
                    <strong className="text-foreground">suspension</strong> of
                    your queue access.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Recent Tickets */}
            {recentTickets.length > 0 && (
              <RecentTicketsCard
                tickets={recentTickets.map((t) => {
                  const fullTicket =
                    `${t.queue?.PreferredPrefix ?? ""}${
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
                })}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
