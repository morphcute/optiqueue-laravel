// src/app/counters/page.tsx
import CounterTable from "@/components/counters/counter-table";
import { fetchCounters } from "@/lib/api";

export const revalidate = 0;

export default async function CounterListPage() {
  try {
    const counters = await fetchCounters();
    const lastUpdated = new Date().toLocaleString();

    return (
      <div className="w-full">
        <div className="mx-auto w-full max-w-7xl space-y-4 px-2 sm:space-y-6 sm:px-4 lg:px-6">
          {/* Header */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-lg font-semibold sm:text-2xl">Counters</h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Manage counters and their assigned services/users.
              </p>
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Last updated: {lastUpdated} ({counters.length}{" "}
              {counters.length === 1 ? "counter" : "counters"})
            </p>
          </div>

          {/* Table card */}
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground sm:px-6">
              <span className="font-medium">Counter list</span>
            </div>
            <div className="overflow-x-auto">
              <CounterTable counters={counters} />
            </div>
          </div>

          {/* Empty state */}
          {counters.length === 0 && (
            <div className="py-10 text-center text-sm text-muted-foreground">
              <p className="mb-1 text-base font-medium">No counters found</p>
              <p>Add your first counter to get started.</p>
            </div>
          )}
        </div>
      </div>
    );
  } catch (err) {
    console.error("❌ Error loading counters page:", err);
    return (
      <div className="w-full">
        <div className="mx-auto w-full max-w-7xl space-y-4 px-2 sm:px-4 lg:px-6">
          <h1 className="text-lg font-semibold sm:text-2xl">Counters</h1>
          <div className="overflow-hidden rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive sm:px-6">
            <p className="font-medium">
              Failed to load counters. Please check the server logs.
            </p>
          </div>
        </div>
      </div>
    );
  }
}
