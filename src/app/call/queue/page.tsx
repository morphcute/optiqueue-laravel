import QueueTable from "../../../components/call/queue-table";

async function getQueueData() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/queue`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch queue data");
  return res.json();
}

export default async function QueuePage() {
  const data = await getQueueData();
  const queues = data.queues || [];
  const lastUpdated = new Date().toLocaleString();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Today’s Queue</h1>
        <p className="text-sm text-muted-foreground">
          Last Updated: {lastUpdated}
        </p>
      </div>

      <QueueTable queues={queues} />
    </div>
  );
}
