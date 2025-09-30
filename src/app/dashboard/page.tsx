import { BarChart3, CheckCircle2, ListChecks, XCircle } from "lucide-react";
import { fetchDashboardStats } from "@/lib/api";
import { KpiCard } from "@/components/dashboard/kpi-card";

function formatLongDate(iso: string | number | Date) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function DashboardPage() {
  const stats = await fetchDashboardStats();
  const todayStr = formatLongDate(stats.asOf);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
      <p className="text-sm text-muted-foreground">
        Welcome to your OptiQueue dashboard 🚀
      </p>

      {/* 2x2 grid, equal row height, items stretch */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 auto-rows-[200px] items-stretch">
        <KpiCard
          className="h-full"
          title="Today Queued"
          subtitle={todayStr}
          value={stats.todayQueued}
          icon={ListChecks}
          accent="emerald"
        />
        <KpiCard
          className="h-full"
          title="Today Missed"
          subtitle={todayStr}
          value={stats.todayMissed}
          icon={XCircle}
          accent="orange"
        />
        <KpiCard
          className="h-full"
          title="Today Served"
          subtitle={todayStr}
          value={stats.todayServed}
          icon={CheckCircle2}
          accent="rose"
        />
        <KpiCard
          className="h-full"
          title="Total Served"
          subtitle={`As of ${todayStr}`}
          value={stats.totalServed}
          icon={BarChart3}
          accent="sky"
        />
      </div>
    </div>
  );
}
