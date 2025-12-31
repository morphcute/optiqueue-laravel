// src/app/(admin)/call/queue/page.tsx
import QueueTable, { Queue } from "components/call/queue-table";

async function getQueueData(): Promise<Queue[]> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/queue`, {
    cache: "no-store",
  });

  if (!res.ok) throw new Error("Failed to fetch queue data");

  const data = await res.json();
  const queues = Array.isArray(data.queues) ? data.queues : [];

  return queues.map((q: any) => ({
    QueueID: q.QueueID,
    TicketNumber: q.TicketNumber ?? null,
    ServiceName: q.ServiceName ?? null,
    Status: q.Status,
    CreatedDateTime: q.CreatedDateTime
      ? new Date(q.CreatedDateTime).toISOString()
      : null,
    CalledDateTime: q.CalledDateTime
      ? new Date(q.CalledDateTime).toISOString()
      : null,
  }));
}

export default async function QueuePage() {
  const queues = await getQueueData();
  const lastUpdated = new Date().toLocaleString();

  return (
    <div className="w-full">
      {/* Responsive container */}
      <div className="mx-auto w-full max-w-7xl px-2 sm:px-4 lg:px-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-xl sm:text-2xl font-bold">Today’s Queue</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Last Updated: {lastUpdated}
          </p>
        </div>

        {/* Table wrapper: horizontal scroll on small screens */}
        <div className="rounded-xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <QueueTable queues={queues} />
          </div>
        </div>
      </div>
    </div>
  );
}
