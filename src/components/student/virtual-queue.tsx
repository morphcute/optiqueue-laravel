// src/components/student/virtual-queue.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  DefaultNumber: number;
}

interface ActiveTicket {
  ticketNumber: string;
  serviceName: string;
  departmentName: string;
  position: number; // current position in queue (including self)
  waiting: number;  // people ahead
  queueId: number;
  createdAt: string;
}

interface VirtualQueueProps {
  userId: number;
  availableCredits: number;
}

export function VirtualQueue({ userId, availableCredits }: VirtualQueueProps) {
  const router = useRouter();
  const [step, setStep] = useState<"departments" | "services" | "confirm">(
    "departments",
  );
  const [departments, setDepartments] = useState<Department[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedDepartment, setSelectedDepartment] =
    useState<Department | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTicket, setActiveTicket] = useState<ActiveTicket | null>(null);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);

  // Load departments on mount
  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    try {
      const res = await fetch("/api/departments");
      const data = await res.json();
      setDepartments(data.departments || []);
    } catch (error) {
      console.error("Failed to load departments:", error);
      toast.error("Failed to load departments");
    }
  };

  const handleDepartmentSelect = async (dept: Department) => {
    setSelectedDepartment(dept);
    setLoading(true);

    try {
      const res = await fetch(`/api/services?departmentId=${dept.departmentId}`);
      const data = await res.json();
      setServices(data.services || []);
      setStep("services");
    } catch (error) {
      console.error("Failed to load services:", error);
      toast.error("Failed to load services");
    } finally {
      setLoading(false);
    }
  };

  const handleServiceSelect = (service: Service) => {
    setSelectedService(service);
    setStep("confirm");
  };

  const handleJoinQueue = async () => {
    if (!selectedService || !selectedDepartment) return;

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
        // data.waiting = position in queue including this ticket
        const waitingAhead = Math.max(0, data.waiting - 1);

        setActiveTicket({
          ticketNumber: data.ticketNumber,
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

        // Reset after a short delay
        setTimeout(() => {
          resetFlow();
        }, 3000);
      } else {
        toast.error(data.message || "Failed to join queue");
      }
    } catch (error) {
      console.error("Failed to join queue:", error);
      toast.error("Error joining queue");
    } finally {
      setLoading(false);
    }
  };

  const resetFlow = () => {
    setStep("departments");
    setSelectedDepartment(null);
    setSelectedService(null);
    setServices([]);
    setShowSuccessDialog(false);
    setActiveTicket(null);
  };

  const goBack = () => {
    if (step === "services") {
      setStep("departments");
      setSelectedDepartment(null);
      setServices([]);
    } else if (step === "confirm") {
      setStep("services");
      setSelectedService(null);
    }
  };

  // Success Dialog
  if (showSuccessDialog && activeTicket) {
    const isNearTurn = activeTicket.waiting <= 3;

    return (
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mb-3 flex items-center justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20">
                <svg
                  className="h-7 w-7 text-emerald-400"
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
            <DialogTitle className="text-center text-xl font-semibold">
              Queue Joined Successfully
            </DialogTitle>
            <DialogDescription className="text-center text-sm text-slate-500">
              Your virtual ticket has been generated.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-3">
            {/* Ticket Number */}
            <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-5 text-center">
              <p className="mb-1 text-xs font-medium uppercase tracking-[0.16em] text-blue-300">
                Ticket Number
              </p>
              <p className="font-mono text-4xl font-black tracking-[0.15em] text-blue-300">
                {activeTicket.ticketNumber}
              </p>
            </div>

            {/* Queue Info */}
<div className="grid grid-cols-2 gap-3 text-center">
  <div className="rounded-lg bg-slate-900/70 p-3">
    <p className="mb-1 text-[11px] text-slate-400">Position</p>
    <p className="text-xl font-semibold text-slate-50">
      #{activeTicket.position}
    </p>
  </div>
  <div className="rounded-lg bg-slate-900/70 p-3">
    <p className="mb-1 text-[11px] text-slate-400">Ahead of you</p>
    <p className="text-xl font-semibold text-slate-50">
      {activeTicket.waiting}
    </p>
  </div>
</div>

{/* Text line: X people waiting ahead */}
<p className="mt-2 text-center text-xs text-slate-400">
  {activeTicket.waiting === 0
    ? "Ikaw na ang susunod."
    : `${activeTicket.waiting} ${
        activeTicket.waiting === 1 ? "person" : "people"
      } waiting ahead.`}
</p>


            {/* Near-turn notice */}
            {isNearTurn && (
              <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3">
                <svg
                  className="mt-[2px] h-4 w-4 text-amber-400"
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
                <p className="text-xs text-amber-100">
                  Malapit na turn mo, please be ready sa counter. Huwag
                  lalayo sa area habang naghihintay.
                </p>
              </div>
            )}

            {/* Service Details */}
            <div className="border-t border-slate-800 pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Department</span>
                <span className="font-medium text-slate-50">
                  {activeTicket.departmentName}
                </span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-slate-400">Service</span>
                <span className="font-medium text-slate-50">
                  {activeTicket.serviceName}
                </span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-slate-400">Joined</span>
                <span className="text-[11px] text-slate-300">
                  {new Date(activeTicket.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <Button onClick={resetFlow} className="w-full">
            Done
          </Button>
        </DialogContent>
      </Dialog>
    );
  }

  // Confirm Step
  if (step === "confirm" && selectedService && selectedDepartment) {
    return (
      <Card className="border-slate-800/80 bg-slate-900/70">
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-base">
            <span>Confirm Queue Join</span>
            <Button variant="ghost" size="sm" onClick={goBack}>
              <svg
                className="mr-1 h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Back
            </Button>
          </CardTitle>
          <CardDescription className="text-xs text-slate-400">
            Review your selection before joining the queue.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Selection Summary */}
          <div className="space-y-3 rounded-lg border border-blue-500/30 bg-blue-500/5 p-4">
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-300">
                Department
              </p>
              <p className="text-sm font-semibold text-slate-50">
                {selectedDepartment.name}
              </p>
            </div>
            <div className="border-t border-blue-500/20 pt-3">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-300">
                Service
              </p>
              <p className="text-sm font-semibold text-slate-50">
                {selectedService.Name}
              </p>
            </div>
          </div>

          {/* Credit Usage Info */}
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-amber-500/20">
                <svg
                  className="h-4 w-4 text-amber-300"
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
              <div className="text-xs text-amber-100">
                <p className="mb-1 font-semibold">Credit Usage</p>
                <p>
                  This will use <strong>1 credit</strong>. You have{" "}
                  <strong>{availableCredits} credits</strong> remaining today.
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={goBack}
              className="flex-1 border-slate-700 bg-slate-900/40 text-slate-200 hover:bg-slate-800/80"
            >
              Cancel
            </Button>
            <Button
              onClick={handleJoinQueue}
              disabled={loading || availableCredits <= 0}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              {loading ? (
                <>
                  <svg
                    className="mr-2 h-4 w-4 animate-spin"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Joining...
                </>
              ) : (
                <>
                  <svg
                    className="mr-2 h-4 w-4"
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
                  Join Queue
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Services Step
  if (step === "services" && selectedDepartment) {
    return (
      <Card className="border-slate-800/80 bg-slate-900/70">
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-base">
            <span>Select a Service</span>
            <Button variant="ghost" size="sm" onClick={goBack}>
              <svg
                className="mr-1 h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Back
            </Button>
          </CardTitle>
          <CardDescription className="text-xs text-slate-400">
            {selectedDepartment.name}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <div className="text-center">
                <svg
                  className="mx-auto mb-3 h-7 w-7 animate-spin text-blue-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                <p className="text-sm text-slate-400">Loading services...</p>
              </div>
            </div>
          ) : services.length === 0 ? (
            <div className="py-10 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-800">
                <svg
                  className="h-6 w-6 text-slate-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                  />
                </svg>
              </div>
              <p className="text-sm text-slate-400">
                No services available for this department.
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {services.map((service) => (
                <button
                  key={service.ServiceID}
                  onClick={() => handleServiceSelect(service)}
                  className="group relative flex items-center justify-between overflow-hidden rounded-lg border border-slate-800 bg-slate-900/70 px-4 py-3 text-left transition-all hover:-translate-y-[1px] hover:border-blue-500/60 hover:bg-slate-900 hover:shadow-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-blue-600/80 text-sm font-bold text-white">
                      {service.Prefix}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-50">
                        {service.Name}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Prefix: {service.Prefix}
                      </p>
                    </div>
                  </div>
                  <svg
                    className="h-4 w-4 text-blue-400 transition-transform group-hover:translate-x-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  // Departments Step (Default)
  return (
    <Card className="border-slate-800/80 bg-slate-900/70">
      <CardHeader>
        <CardTitle className="text-base">Join a Queue</CardTitle>
        <CardDescription className="text-xs text-slate-400">
          Select a department to see available services.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {departments.length === 0 ? (
          <div className="py-10 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-800">
              <svg
                className="h-6 w-6 text-slate-500"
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
            <p className="text-sm text-slate-400">No departments available.</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {departments.map((dept) => (
              <button
                key={dept.departmentId}
                onClick={() => handleDepartmentSelect(dept)}
                className="group relative overflow-hidden rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 px-4 py-5 text-center text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-[1px] hover:shadow-lg"
              >
                <div className="absolute inset-0 bg-white/0 transition-colors group-hover:bg-white/10" />
                <div className="relative z-10">
                  <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-white/20">
                    <svg
                      className="h-5 w-5"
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
                  <p className="text-sm font-bold">{dept.name}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
