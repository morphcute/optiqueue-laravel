// src/app/services/page.tsx - USE YOUR WORKING lib/api.ts
import ServiceTable from "@/components/services/service-table";
import { fetchServices } from "@/lib/api"; // ✅ Your working lib!

export default async function ServiceListPage() {
  // ✅ Uses your PERFECT lib/api.ts fetchServices()
  const data = await fetchServices();
  const services = Array.isArray(data.services) ? data.services : [];
  const lastUpdated = new Date().toLocaleString();

  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-7xl px-2 sm:px-4 lg:px-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-xl sm:text-2xl font-bold">Services</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Last Updated: {lastUpdated} ({services.length} services)
          </p>
        </div>

        {/* Table */}
        <div className="rounded-xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <ServiceTable services={services} />
          </div>
        </div>

        {/* Empty state */}
        {services.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-lg mb-2">No services found</p>
            <p className="text-sm">Add your first service to get started!</p>
          </div>
        )}
      </div>
    </div>
  );
}
