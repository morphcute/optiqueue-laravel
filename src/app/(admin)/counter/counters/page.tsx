// src/app/counters/page.tsx - FIXED
import CounterTable from "@/components/counters/counter-table";
import { fetchCounters } from "@/lib/api"; // ✅ Use lib function

export const revalidate = 0; // ✅ Disable caching - always fetch fresh data

export default async function CounterListPage() {
  try {
    // ✅ Fetch counters from lib (which includes service names & users)
    const counters = await fetchCounters();
    const lastUpdated = new Date().toLocaleString();

    return (
      <div className="w-full">
        <div className="mx-auto w-full max-w-7xl px-2 sm:px-4 lg:px-6 space-y-4 sm:space-y-6">
          {/* Header */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-xl sm:text-2xl font-bold">Counters</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Last Updated: {lastUpdated} ({counters.length} counters)
            </p>
          </div>

          {/* Table */}
          <div className="rounded-xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <CounterTable counters={counters} />
            </div>
          </div>

          {/* Empty state */}
          {counters.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p className="text-lg mb-2">No counters found</p>
              <p className="text-sm">Add your first counter to get started!</p>
            </div>
          )}
        </div>
      </div>
    );
  } catch (err) {
    console.error("❌ Error loading counters page:", err);
    return (
      <div className="w-full">
        <div className="mx-auto w-full max-w-7xl px-2 sm:px-4 lg:px-6 space-y-4 sm:space-y-6">
          <h1 className="text-xl sm:text-2xl font-bold">Counters</h1>
          <div className="rounded-xl border border-red-500 bg-red-50 p-4">
            <p className="text-red-800">Failed to load counters. Please check the server logs.</p>
          </div>
        </div>
      </div>
    );
  }
}