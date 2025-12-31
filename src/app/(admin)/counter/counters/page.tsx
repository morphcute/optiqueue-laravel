// src/app/(admin)/counter/counters/page.tsx (adjust path as needed)
import CounterTable from "@/components/counters/counter-table";

async function getCounters() {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/counters`,
    {
      cache: "no-store",
    }
  );
  if (!res.ok) throw new Error("Failed to fetch counters");
  return res.json();
}

export default async function CounterListPage() {
  const data = await getCounters();
  const counters = data?.counters || [];
  const lastUpdated = new Date().toLocaleString();

  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-7xl px-2 sm:px-4 lg:px-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-xl sm:text-2xl font-bold">Counters</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Last Updated: {lastUpdated}
          </p>
        </div>

        {/* Table */}
        <div className="rounded-xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <CounterTable counters={counters} />
          </div>
        </div>
      </div>
    </div>
  );
}
