// src/app/services/page.tsx
import ServiceTable from "@/components/services/service-table";
import { fetchServices } from "@/lib/api";

export const revalidate = 0;

export default async function ServiceListPage() {
  const data = await fetchServices();
  const services = Array.isArray(data) ? data : [];
  const lastUpdated = new Date().toLocaleString();

  return (
    <div className="w-full">
      <div className="w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-semibold sm:text-2xl text-foreground">Services</h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Manage services offered by each department.
            </p>
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Last updated: {lastUpdated} ({services.length}{" "}
            {services.length === 1 ? "service" : "services"})
          </p>
        </div>

        {/* Table */}
        <ServiceTable services={services} />

        {/* Empty state */}
        {services.length === 0 && (
          <div className="py-10 text-center text-sm text-muted-foreground">
            <p className="mb-1 text-base font-semibold text-foreground">No services found</p>
            <p>Add your first service to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}
