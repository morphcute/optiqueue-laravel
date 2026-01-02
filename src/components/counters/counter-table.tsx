"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Counter {
  CountersID: number;
  counterName: string;
  serviceName?: string | null;
  serviceName1?: string | null;
  serviceName2?: string | null;
  serviceName3?: string | null;
  assignedUserName?: string | null;
  status: "Active" | "Inactive" | string;
}

export default function CounterTableRedesign({ counters }: { counters: Counter[] }) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const router = useRouter();

  const getServices = (counter: Counter) => {
    return [
      counter.serviceName,
      counter.serviceName1,
      counter.serviceName2,
      counter.serviceName3,
    ]
      .filter(Boolean)
      .filter((s) => s !== "N/A") as string[];
  };

  if (!counters || counters.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">
        <p className="text-base font-medium">No counters available</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/60">
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Counter
            </th>
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Services
            </th>
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Assigned user
            </th>
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Status
            </th>
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {counters.flatMap((counter) => {
            const services = getServices(counter);
            const isExpanded = expandedId === counter.CountersID;

            return [
              <tr
                key={counter.CountersID}
                className="border-b border-border bg-card hover:bg-muted/60 transition-colors"
              >
                <td className="px-4 py-2.5 font-medium text-foreground sm:px-6">
                  {counter.counterName}
                </td>

                {/* Services with expand button */}
                <td className="px-4 py-2.5 sm:px-6">
                  <div className="flex items-center gap-2">
                    <div className="flex flex-wrap gap-1">
                      {services.slice(0, 1).map((service, idx) => (
                        <span
                          key={idx}
                          className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary"
                        >
                          {service}
                        </span>
                      ))}
                      {services.length > 1 && (
                        <span className="ml-1 text-[11px] text-muted-foreground">
                          +{services.length - 1}
                        </span>
                      )}
                    </div>
                    {services.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : counter.CountersID)
                        }
                        className="ml-1 inline-flex rounded-md p-1 text-muted-foreground hover:bg-muted"
                        title="Show all services"
                      >
                        <ChevronDown
                          size={14}
                          className={`transition-transform ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    )}
                  </div>
                </td>

                <td className="px-4 py-2.5 text-foreground sm:px-6">
                  {counter.assignedUserName || (
                    <span className="text-xs text-muted-foreground">Unassigned</span>
                  )}
                </td>

                <td className="px-4 py-2.5 sm:px-6">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      counter.status === "Active"
                        ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/40"
                        : "bg-destructive/10 text-destructive border border-destructive/40"
                    }`}
                  >
                    {counter.status}
                  </span>
                </td>

                <td className="px-4 py-2.5 sm:px-6">
                  <button
                    type="button"
                    onClick={() =>
                      router.push(`/counter/edit/${counter.CountersID}`)
                    }
                    className="inline-flex items-center rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    Edit
                  </button>
                </td>
              </tr>,
              ...(isExpanded && services.length > 1
                ? [
                    <tr
                      key={`expanded-${counter.CountersID}`}
                      className="border-b border-border bg-muted/50"
                    >
                      <td colSpan={5} className="px-4 py-3 sm:px-6">
                        <div className="space-y-2">
                          <p className="mb-1 text-xs font-semibold text-muted-foreground">
                            All services ({services.length})
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {services.map((service, idx) => (
                              <span
                                key={idx}
                                className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                              >
                                {service}
                              </span>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>,
                  ]
                : []),
            ];
          })}
        </tbody>
      </table>
    </div>
  );
}
