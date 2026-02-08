"use client";

import { ChevronDown, Search, MoreVertical, Edit, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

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

export default function CounterTable({ counters }: { counters: Counter[] }) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState("");
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this counter?")) {
      try {
        const res = await fetch(`/api/counters/${id}`, { method: "DELETE" });
        if (res.ok) {
          toast.success("Counter deleted");
          router.refresh();
        } else {
          toast.error("Failed to delete counter");
        }
      } catch (err) {
        toast.error("Error deleting counter");
      }
    }
  };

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return counters;
    return counters.filter((c) => {
      const services = getServices(c).join(" ");
      return [c.counterName, c.assignedUserName ?? "", services, c.status]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [counters, search]);

  if (!counters || counters.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        <p className="text-lg font-medium">No counters available</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            ref={searchRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search counters..."
            className="w-full h-10 rounded-xl border border-border bg-background pl-10 pr-16 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex pointer-events-none">
            <span className="inline-flex h-5 items-center justify-center rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              Ctrl K
            </span>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">
          Showing {filtered.length} of {counters.length}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm" ref={menuRef}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/60">
                <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">Counter</th>
                <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">Services</th>
                <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">Assigned User</th>
                <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">Status</th>
                <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((counter) => {
                const services = getServices(counter);
                const isExpanded = expandedId === counter.CountersID;

                return (
                  <>
                    <tr
                      key={counter.CountersID}
                      className="group border-b border-border/60 hover:bg-accent/40 transition-colors bg-card"
                    >
                      <td className="px-4 sm:px-6 py-3 font-medium text-foreground">
                        {counter.counterName}
                      </td>

                      <td className="px-4 sm:px-6 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex flex-wrap gap-1">
                            {services.slice(0, 1).map((service, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary ring-1 ring-inset ring-primary/20"
                              >
                                {service}
                              </span>
                            ))}
                            {services.length > 1 && (
                              <span className="text-xs text-muted-foreground">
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
                              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                            >
                              <ChevronDown
                                size={14}
                                className={`transition-transform duration-200 ${
                                  isExpanded ? "rotate-180" : ""
                                }`}
                              />
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="px-4 sm:px-6 py-3 text-muted-foreground">
                        {counter.assignedUserName || (
                          <span className="text-xs italic opacity-50">Unassigned</span>
                        )}
                      </td>

                      <td className="px-4 sm:px-6 py-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                            counter.status === "Active"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20"
                              : "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20"
                          }`}
                        >
                          {counter.status}
                        </span>
                      </td>

                      <td className="px-4 sm:px-6 py-3">
                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(openMenuId === counter.CountersID ? null : counter.CountersID);
                            }}
                            className="inline-flex items-center justify-center rounded-lg border border-transparent p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-all"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>

                          {openMenuId === counter.CountersID && (
                            <div className="absolute right-0 top-full mt-1 w-48 rounded-lg border border-border bg-popover text-popover-foreground shadow-lg z-50 animate-in fade-in zoom-in-95 duration-200">
                              <div className="p-1">
                                <button
                                  onClick={() => router.push(`/counter/edit/${counter.CountersID}`)}
                                  className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent hover:text-accent-foreground transition-colors text-left"
                                >
                                  <Edit className="h-4 w-4" />
                                  Edit Counter
                                </button>
                                <div className="h-px bg-border my-1" />
                                <button
                                  onClick={() => handleDelete(counter.CountersID)}
                                  className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-red-500/10 text-red-600 dark:text-red-400 transition-colors text-left"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Delete
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                    {isExpanded && services.length > 1 && (
                      <tr className="bg-muted/30">
                        <td colSpan={5} className="px-4 sm:px-6 py-3">
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-muted-foreground">
                              All Assigned Services ({services.length})
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {services.map((service, idx) => (
                                <span
                                  key={idx}
                                  className="inline-flex items-center rounded-md bg-background px-2 py-1 text-xs font-medium text-foreground ring-1 ring-inset ring-border shadow-sm"
                                >
                                  {service}
                                </span>
                              ))}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
