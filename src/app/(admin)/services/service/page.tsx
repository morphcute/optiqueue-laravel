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
      <div className="mx-auto w-full max-w-7xl space-y-4 px-2 sm:space-y-6 sm:px-4 lg:px-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-semibold sm:text-2xl">Services</h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Manage services offered by each department.
            </p>
          </div>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Last updated: {lastUpdated} ({services.length}{" "}
            {services.length === 1 ? "service" : "services"})
          </p>
        </div>

        {/* Table card */}
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground sm:px-6">
            <span className="font-medium">Service list</span>
          </div>
          <div className="overflow-x-auto">
            <ServiceTable services={services} />
          </div>
        </div>

        {/* Empty state */}
        {services.length === 0 && (
          <div className="py-10 text-center text-sm text-muted-foreground">
            <p className="mb-1 text-base font-medium">No services found</p>
            <p>Add your first service to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}
