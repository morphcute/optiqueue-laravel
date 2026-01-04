// src/components/student/virtual-queue.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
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

  // Load departments on mount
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

  // Load all services for all departments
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

  // Toggle expanded department set
  const toggleDepartment = (deptId: number) => {
    setExpandedDepts((prev) => {
      const next = new Set(prev);
      if (next.has(deptId)) {
        next.delete(deptId);
      } else {
        next.add(deptId);
      }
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
        router.refresh();
        toast.success("✅ Successfully joined queue!");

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

  // Helper to get prefix
  const getDisplayPrefix = (service: Service) => {
    return service.PreferredPrefix || service.Prefix;
  };

  // Filter departments and services based on search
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

  // Success Dialog
  if (showSuccessDialog && activeTicket) {
    const isNearTurn = activeTicket.waiting <= 3;
    const fullTicketNumber = `${activeTicket.preferredPrefix}${activeTicket.ticketNumber}`;

    return (
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-md border border-border bg-card text-foreground">
          <DialogHeader>
            <div className="mb-4 flex items-center justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15">
                <svg
                  className="h-8 w-8 text-emerald-500"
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
            </div>
            <DialogTitle className="text-center text-xl font-bold">
              Queue Joined Successfully
            </DialogTitle>
            <DialogDescription className="text-center text-sm text-muted-foreground">
              Your virtual ticket has been generated.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="rounded-xl border border-primary/40 bg-primary/10 p-6 text-center">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">
                Ticket Number
              </p>
              <p className="font-mono text-5xl font-black tracking-wider text-primary">
                {fullTicketNumber}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-muted p-4">
                <p className="mb-1 text-xs text-muted-foreground">Position</p>
                <p className="text-2xl font-bold">
                  #{activeTicket.position}
                </p>
              </div>
              <div className="rounded-xl bg-muted p-4">
                <p className="mb-1 text-xs text-muted-foreground">
                  Ahead of you
                </p>
                <p className="text-2xl font-bold">{activeTicket.waiting}</p>
              </div>
            </div>

            <p className="text-center text-sm text-foreground">
              {activeTicket.waiting === 0
                ? "You're next in line!"
                : `${activeTicket.waiting} ${
                    activeTicket.waiting === 1 ? "person" : "people"
                  } waiting ahead.`}
            </p>

            {isNearTurn && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
                <svg
                  className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600"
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
                <p className="text-xs text-amber-900">
                  Your turn is coming soon! Please be ready at the counter and
                  stay in the area.
                </p>
              </div>
            )}

            <div className="space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Department</span>
                <span className="font-semibold">
                  {activeTicket.departmentName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Service</span>
                <span className="font-semibold">
                  {activeTicket.serviceName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Joined</span>
                <span className="text-xs text-muted-foreground">
                  {new Date(activeTicket.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <Button
            onClick={resetFlow}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
          >
            Done
          </Button>
        </DialogContent>
      </Dialog>
    );
  }

  // Confirm Step
  if (step === "confirm" && selectedService && selectedDepartment) {
    return (
      <div className="space-y-5">
        <button
          onClick={goBack}
          className="flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to queues
        </button>

        <div className="space-y-5 rounded-xl border border-border bg-card p-5">
          <div>
            <h3 className="text-base font-bold">Confirm Queue Join</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Review your selection before joining the queue.
            </p>
          </div>

          <div className="space-y-4 rounded-xl border border-primary/30 bg-primary/5 p-5">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Department
              </p>
              <p className="text-base font-bold text-foreground">
                {selectedDepartment.name}
              </p>
            </div>
            <div className="border-t border-primary/20 pt-4">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Service
              </p>
              <p className="text-base font-bold text-foreground">
                {selectedService.Name}
              </p>

              {selectedService.Instructions && (
                <div className="mt-3 rounded-lg bg-muted/50 p-3">
                  <p className="mb-1 text-xs font-semibold text-foreground">
                    Instructions
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedService.Instructions}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Credit Usage */}
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-amber-500/20">
                <svg
                  className="h-5 w-5 text-foreground"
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
              <div className="text-sm text-amber-900">
                <p className="mb-1 font-semibold">Credit Usage</p>
                <p className="text-xs sm:text-sm">
                  This will use <strong>1 credit</strong>. You have{" "}
                  <strong>{availableCredits} credits</strong> remaining today.
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={goBack}
              className="flex-1 border-border bg-background text-foreground hover:bg-muted"
            >
              Cancel
            </Button>
            <Button
              onClick={handleJoinQueue}
              disabled={loading || availableCredits <= 0}
              className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {loading || joining ? (
                <span className="flex items-center gap-2">
                  <svg
                    className="h-4 w-4 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="2"
                      fill="none"
                      opacity="0.25"
                    />
                    <path
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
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

  // Main Department & Services View
  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search departments or services..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-xl border border-input bg-background py-3 pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Loading / Empty / List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-muted border-t-primary" />
            <p className="mt-3 text-sm text-muted-foreground">
              Loading queues...
            </p>
          </div>
        </div>
      ) : filteredDepartments.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted">
            <svg
              className="h-8 w-8 text-muted-foreground"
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
          <p className="mt-4 text-sm font-medium text-foreground">
            {searchTerm
              ? "No queues match your search"
              : "No departments available"}
          </p>
          {searchTerm && (
            <p className="mt-1 text-xs text-muted-foreground">
              Try a different search term
            </p>
          )}
        </div>
      ) : (
        <div className="max-h-[500px] space-y-3 overflow-y-auto pr-1 scrollbar-thin scrollbar-track-muted scrollbar-thumb-muted-foreground/50">
          {filteredDepartments.map((dept) => {
            const isExpanded = expandedDepts.has(dept.departmentId);

            return (
              <div
                key={dept.departmentId}
                className="overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/40"
              >
                {/* Department Header */}
                <button
                  onClick={() => toggleDepartment(dept.departmentId)}
                  className="flex w-full items-center justify-between px-4 py-4 text-left transition hover:bg-muted"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                      <svg
                        className="h-5 w-5 text-primary"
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
                      <h3 className="text-sm font-semibold">
                        {dept.departmentName}
                      </h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {dept.services.length} service
                        {dept.services.length !== 1 ? "s" : ""} available
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isExpanded && (
                      <span className="rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">
                        Open
                      </span>
                    )}
                    <svg
                      className={`h-5 w-5 text-muted-foreground transition-transform ${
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

                {/* Services List */}
                {isExpanded && (
                  <div className="border-t border-border bg-muted/40">
                    <div className="space-y-1 p-3">
                      {dept.services.map((service) => (
                        <div
                          key={service.ServiceID}
                          className="flex items-center justify-between rounded-lg bg-background p-3 transition-colors hover:bg-muted"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-muted">
                              <span className="text-xs font-bold text-muted-foreground">
                                {getDisplayPrefix(service)}
                              </span>
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-semibold">
                                {service.Name}
                              </p>
                              {service.Instructions && (
                                <p className="mt-1 text-xs text-muted-foreground/80">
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
                            className="ml-2 flex-shrink-0 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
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

      {/* Credits Footer */}
      <div className="flex items-center justify-between rounded-xl border border-primary/30 bg-primary/5 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15">
            <svg
              className="h-5 w-5 text-primary"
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
            <p className="text-sm font-bold">Credits Available</p>
            <p className="text-xs text-muted-foreground">
              1 credit per queue join
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-primary">
            {availableCredits}
            <span className="text-base font-normal text-muted-foreground">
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
