// src/components/student/virtual-queue.tsx
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, X, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import toast from "react-hot-toast";

interface Department {
  departmentId: number;
  name: string;
}

interface Service {
  ServiceID: number;
  Name: string;
  Prefix: string;
  PreferredPrefix?: string;
  DefaultNumber: number;
  Instructions?: string;
}

interface ActiveTicket {
  ticketNumber: string;
  preferredPrefix: string;
  serviceName: string;
  departmentName: string;
  position: number;
  waiting: number;
  queueId: number;
  createdAt: string;
}

interface VirtualQueueProps {
  userId: number;
  availableCredits: number;
}

interface DepartmentGroup {
  departmentId: number;
  departmentName: string;
  services: Service[];
}

export function VirtualQueue({ userId, availableCredits }: VirtualQueueProps) {
  const [step, setStep] = useState<"departments" | "confirm">("departments");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [groupedDepartments, setGroupedDepartments] = useState<
    DepartmentGroup[]
  >([]);
  const [selectedDepartment, setSelectedDepartment] =
    useState<Department | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTicket, setActiveTicket] = useState<ActiveTicket | null>(null);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedDepts, setExpandedDepts] = useState<Set<number>>(new Set());
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/departments");
      const data = await res.json();
      const depts = data.departments || [];
      setDepartments(depts);
    } catch (error) {
      console.error("Failed to load departments:", error);
      toast.error("Failed to load departments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadAllServices = async () => {
      if (departments.length === 0) return;

      try {
        const servicePromises = departments.map(async (dept) => {
          const res = await fetch(
            `/api/services?departmentId=${dept.departmentId}`,
          );
          const data = await res.json();
          return {
            departmentId: dept.departmentId,
            departmentName: dept.name,
            services: data.services || [],
          };
        });

        const results = await Promise.all(servicePromises);
        setGroupedDepartments(results);
      } catch (error) {
        console.error("Failed to load services:", error);
      }
    };

    loadAllServices();
  }, [departments]);

  const toggleDepartment = (deptId: number) => {
    setExpandedDepts((prev) => {
      const next = new Set(prev);
      if (next.has(deptId)) next.delete(deptId);
      else next.add(deptId);
      return next;
    });
  };

  const handleServiceSelect = (service: Service, dept: Department) => {
    setSelectedService(service);
    setSelectedDepartment(dept);
    setStep("confirm");
  };

  const handleJoinQueue = async () => {
    if (!selectedService || !selectedDepartment) return;

    setJoining(true);
    setLoading(true);

    try {
      const res = await fetch("/api/queue/generate-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceid: selectedService.ServiceID,
          userId: userId,
        }),
      });

      const data = await res.json();

      if (data.status === "success") {
        const waitingAhead = Math.max(0, data.waiting - 1);

        setActiveTicket({
          ticketNumber: data.ticketNumber,
          preferredPrefix:
            data.preferredPrefix ||
            selectedService.PreferredPrefix ||
            selectedService.Prefix,
          serviceName: selectedService.Name,
          departmentName: selectedDepartment.name,
          position: data.waiting,
          waiting: waitingAhead,
          queueId: data.queueId,
          createdAt: new Date().toISOString(),
        });

        setShowSuccessDialog(true);
        toast.success("✅ Successfully joined queue!");

        // Trigger SWR refresh in StudentDashboardClient so Recent Tickets updates
        if (
          typeof window !== "undefined" &&
          (window as any).refreshRecentTickets
        ) {
          (window as any).refreshRecentTickets();
        }

        setTimeout(() => {
          resetFlow();
        }, 10000);
      } else {
        toast.error(data.message || "Failed to join queue");
      }
    } catch (error) {
      console.error("Failed to join queue:", error);
      toast.error("Error joining queue");
    } finally {
      setLoading(false);
      setJoining(false);
    }
  };

  const resetFlow = () => {
    setStep("departments");
    setSelectedDepartment(null);
    setSelectedService(null);
    setShowSuccessDialog(false);
    setActiveTicket(null);
  };

  const goBack = () => {
    if (step === "confirm") {
      setStep("departments");
      setSelectedService(null);
      setSelectedDepartment(null);
    }
  };

  const getDisplayPrefix = (service: Service) => {
    return service.PreferredPrefix || service.Prefix;
  };

  const filteredDepartments = groupedDepartments
    .map((dept) => ({
      ...dept,
      services: dept.services.filter(
        (service) =>
          service.Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          dept.departmentName.toLowerCase().includes(searchTerm.toLowerCase()),
      ),
    }))
    .filter((dept) => dept.services.length > 0);

  // SUCCESS DIALOG
  if (showSuccessDialog && activeTicket) {
    const isNearTurn = activeTicket.waiting <= 3;
    const fullTicketNumber = `${activeTicket.preferredPrefix}${activeTicket.ticketNumber}`;

    return (
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="w-full max-w-[calc(100%-2rem)] rounded-2xl border border-slate-200 bg-card p-0 text-foreground sm:max-w-md dark:border-slate-800">
          <DialogHeader className="relative border-b border-slate-200 bg-gradient-to-br from-emerald-500 via-emerald-500 to-emerald-600 px-4 py-5 text-center text-white dark:border-slate-800">
            <button
              onClick={resetFlow}
              className="absolute right-2 top-2 rounded-md p-1 text-emerald-100 hover:bg-emerald-600/60 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
                <svg
                  className="h-7 w-7"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <DialogTitle className="text-base font-semibold">
                Queue Joined Successfully
              </DialogTitle>
              <DialogDescription className="text-xs text-emerald-100">
                Your virtual ticket has been generated.
              </DialogDescription>
            </div>
          </DialogHeader>

          <div className="space-y-4 px-4 pb-4 pt-4 text-sm">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-5 text-center dark:border-emerald-900/50 dark:bg-emerald-950/40">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
                Ticket Number
              </p>
              <p className="font-mono text-3xl font-black tracking-[0.22em] text-emerald-800 dark:text-emerald-100">
                {fullTicketNumber}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center text-xs">
              <div className="rounded-xl bg-muted px-3 py-3 dark:bg-slate-800">
                <p className="mb-1 text-[10px] font-medium text-muted-foreground">
                  Position
                </p>
                <p className="text-xl font-bold text-foreground">
                  #{activeTicket.position}
                </p>
              </div>
              <div className="rounded-xl bg-muted px-3 py-3 dark:bg-slate-800">
                <p className="mb-1 text-[10px] font-medium text-muted-foreground">
                  Ahead of you
                </p>
                <p className="text-xl font-bold text-foreground">
                  {activeTicket.waiting}
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-blue-50 px-3 py-2 text-center text-xs dark:bg-blue-950/30">
              {activeTicket.waiting === 0
                ? "You're next in line!"
                : `${activeTicket.waiting} ${
                    activeTicket.waiting === 1 ? "person" : "people"
                  } waiting ahead.`}
            </div>

            {isNearTurn && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-3 py-3 text-xs dark:border-amber-900/40 dark:bg-amber-950/40">
                <svg
                  className="mt-[2px] h-4 w-4 flex-shrink-0 text-amber-600 dark:text-amber-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="leading-snug text-amber-900 dark:text-amber-100">
                  Your turn is coming soon. Please be ready at the counter and
                  stay in the area.
                </p>
              </div>
            )}

            <div className="space-y-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Department</span>
                <span className="max-w-[60%] truncate text-right font-semibold">
                  {activeTicket.departmentName}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Service</span>
                <span className="max-w-[60%] truncate text-right font-semibold">
                  {activeTicket.serviceName}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Joined</span>
                <span className="text-[11px] text-muted-foreground">
                  {new Date(activeTicket.createdAt).toLocaleString()}
                </span>
              </div>
            </div>

            <Button
              onClick={resetFlow}
              className="mt-1 w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // CONFIRM STEP
  if (step === "confirm" && selectedService && selectedDepartment) {
    return (
      <div className="space-y-4">
        <button
          onClick={goBack}
          className="flex items-center gap-2 text-xs text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to queues
        </button>

        <div className="space-y-4 rounded-xl border border-slate-200 bg-card p-4 text-sm dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold">Confirm Queue Join</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Review your selection before joining the queue.
            </p>
          </div>

          <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Department
              </p>
              <p className="text-sm font-semibold text-foreground">
                {selectedDepartment.name}
              </p>
            </div>
            <div className="border-t border-primary/20 pt-3">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                Service
              </p>
              <p className="text-sm font-semibold text-foreground">
                {selectedService.Name}
              </p>

              {selectedService.Instructions && (
                <div className="mt-2 rounded-lg bg-muted/60 p-3 text-xs">
                  <p className="mb-1 font-semibold text-foreground">
                    Instructions
                  </p>
                  <p className="text-muted-foreground">
                    {selectedService.Instructions}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs dark:border-amber-900/40 dark:bg-amber-950/40">
            <div className="flex items-start gap-3">
              <div className="mt-[2px] flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/40">
                <svg
                  className="h-4 w-4 text-amber-700 dark:text-amber-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <div className="text-amber-900 dark:text-amber-100">
                <p className="mb-1 text-xs font-semibold">Credit usage</p>
                <p>
                  This will use <strong>1 credit</strong>. You have{" "}
                  <strong>{availableCredits} credits</strong> remaining today.
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={goBack}
              className="flex-1 rounded-lg border-slate-200 bg-background text-xs hover:bg-muted dark:border-slate-800"
            >
              Cancel
            </Button>
            <Button
              onClick={handleJoinQueue}
              disabled={loading || joining || availableCredits <= 0}
              className="flex-1 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {loading || joining ? (
                <span className="flex items-center justify-center gap-1.5">
                  <svg
                    className="h-3.5 w-3.5 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="opacity-25"
                    />
                    <path
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Joining...
                </span>
              ) : (
                "Join Queue"
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // MAIN VIEW (no internal scroll; parent card controls height)
  return (
    <div className="space-y-4 text-sm">
      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search departments or services..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-xl border border-input bg-background py-2.5 pl-9 pr-8 text-xs text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-10">
          <div className="text-center text-xs">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
            <p className="mt-3 text-muted-foreground">Loading queues...</p>
          </div>
        </div>
      ) : filteredDepartments.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-card px-6 py-8 text-center text-xs dark:border-slate-800">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <svg
              className="h-6 w-6 text-muted-foreground"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </div>
          <p className="mt-3 font-medium text-foreground">
            {searchTerm
              ? "No queues match your search"
              : "No departments available"}
          </p>
          {searchTerm && (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Try a different search term.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          {filteredDepartments.map((dept) => {
            const isExpanded = expandedDepts.has(dept.departmentId);

            return (
              <div
                key={dept.departmentId}
                className="overflow-hidden rounded-xl border border-slate-200 bg-card transition hover:border-primary/40 dark:border-slate-800"
              >
                <button
                  onClick={() => toggleDepartment(dept.departmentId)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                      <svg
                        className="h-4 w-4 text-primary"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                        />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold">
                        {dept.departmentName}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {dept.services.length} service
                        {dept.services.length !== 1 ? "s" : ""} available
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isExpanded && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                        Open
                      </span>
                    )}
                    <svg
                      className={`h-4 w-4 text-muted-foreground transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-200 bg-muted/40 dark:border-slate-800">
                    <div className="space-y-1 p-3">
                      {dept.services.map((service) => (
                        <div
                          key={service.ServiceID}
                          className="flex items-center justify-between rounded-lg bg-background px-3 py-2.5 hover:bg-muted"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-muted">
                              <span className="text-[11px] font-bold text-muted-foreground">
                                {getDisplayPrefix(service)}
                              </span>
                            </div>
                            <div className="flex-1">
                              <p className="text-xs font-semibold">
                                {service.Name}
                              </p>
                              {service.Instructions && (
                                <p className="mt-1 text-[11px] text-muted-foreground/80">
                                  {service.Instructions}
                                </p>
                              )}
                            </div>
                          </div>

                          <Button
                            onClick={() =>
                              handleServiceSelect(
                                service,
                                departments.find(
                                  (d) =>
                                    d.departmentId === dept.departmentId,
                                )!,
                              )
                            }
                            disabled={availableCredits <= 0}
                            size="sm"
                            className="ml-2 h-7 rounded-lg px-3 text-[11px] font-semibold"
                          >
                            Join
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Credits summary */}
      <div className="flex items-center justify-between rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15">
            <svg
              className="h-4 w-4 text-primary"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div>
            <p className="text-xs font-semibold text-foreground">
              Credits Available
            </p>
            <p className="text-[11px] text-muted-foreground">
              1 credit per queue join
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xl font-bold text-primary">
            {availableCredits}
            <span className="text-xs font-normal text-muted-foreground">
              {" "}
              / 10
            </span>
          </p>
          <p className="text-[10px] text-muted-foreground">
            Resets daily at midnight
          </p>
        </div>
      </div>
    </div>
  );
}
export default VirtualQueue;