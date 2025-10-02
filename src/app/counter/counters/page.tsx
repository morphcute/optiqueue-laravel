import CounterTable from "@/components/counters/counter-table";

async function getCounters() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/counters`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch counters");
  return res.json();
}

export default async function CounterListPage() {
  const data = await getCounters();
  const counters = data?.counters || [];   // 👈 safe fallback
  const lastUpdated = new Date().toLocaleString();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Counters</h1>
        <p className="text-sm text-muted-foreground">Last Updated: {lastUpdated}</p>
      </div>
      <CounterTable counters={counters} />
    </div>
  );
}
