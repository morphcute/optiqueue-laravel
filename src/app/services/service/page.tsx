import ServiceTable from "@/components/services/service-table";

async function getServices() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/services`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch services");
  return res.json();
}

export default async function ServiceListPage() {
  const data = await getServices();
  const services = data.services || [];
  const lastUpdated = new Date().toLocaleString();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Services</h1>
        <p className="text-sm text-muted-foreground">
          Last Updated: {lastUpdated}
        </p>
      </div>

      <ServiceTable services={services} />
    </div>
  );
}
