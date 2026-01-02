"use client";

import { useRouter } from "next/navigation";

interface ServiceRow {
  ServiceID: number;
  Name: string;
  departmentName: string;
  Prefix?: string | null;
  DefaultNumber?: number | null;
  status: "Active" | "Inactive" | string;
  datecreated?: string | null;
}

export default function ServiceTable({ services }: { services: ServiceRow[] }) {
  const router = useRouter();

  if (!services || services.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">
        <p className="text-base font-medium">No services available</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/60">
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Service
            </th>
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Department
            </th>
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Prefix
            </th>
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Default #
            </th>
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Status
            </th>
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Created
            </th>
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {services.map((service) => (
            <tr
              key={service.ServiceID}
              className="border-b border-border bg-card transition-colors hover:bg-muted/60"
            >
              <td className="px-4 py-2.5 font-medium text-foreground sm:px-6">
                {service.Name}
              </td>

              <td className="px-4 py-2.5 sm:px-6">
                <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                  {service.departmentName}
                </span>
              </td>

              <td className="px-4 py-2.5 sm:px-6">
                <code className="inline-flex rounded-md bg-muted px-2 py-0.5 text-[11px] font-mono text-foreground">
                  {service.Prefix || "—"}
                </code>
              </td>

              <td className="px-4 py-2.5 text-muted-foreground sm:px-6">
                {service.DefaultNumber ?? "—"}
              </td>

              <td className="px-4 py-2.5 sm:px-6">
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    service.status === "Active"
                      ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/40"
                      : "bg-destructive/10 text-destructive border border-destructive/40"
                  }`}
                >
                  {service.status}
                </span>
              </td>

              <td className="px-4 py-2.5 text-xs text-muted-foreground sm:px-6">
                {service.datecreated
                  ? new Date(service.datecreated).toLocaleDateString()
                  : "—"}
              </td>

              <td className="px-4 py-2.5 sm:px-6">
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/services/edit/${service.ServiceID}`)
                  }
                  className="inline-flex items-center rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Edit
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
