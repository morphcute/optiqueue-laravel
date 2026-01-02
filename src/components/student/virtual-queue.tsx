// src/components/student/virtual-queue.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Users, Clock, Search, X, ArrowLeft } from "lucide-react";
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
  const [step, setStep] = useState<"departments" | "services" | "confirm">(
    "departments",
  );
  const [departments, setDepartments] = useState<Department[]>([]);
  const [groupedDepartments, setGroupedDepartments] = useState<DepartmentGroup[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTicket, setActiveTicket] = useState<ActiveTicket | null>(null);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedDept, setExpandedDept] = useState<number | null>(null);
  const [joining, setJoining] = useState<number | null>(null);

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
      
      // Auto-expand first department
      if (depts.length > 0) {
        setExpandedDept(depts[0].departmentId);
      }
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
          const res = await fetch(`/api/services?departmentId=${dept.departmentId}`);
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

  const handleServiceSelect = (service: Service, dept: Department) => {
    setSelectedService(service);
    setSelectedDepartment(dept);
    setStep("confirm");
  };

  const handleJoinQueue = async () => {
    if (!selectedService || !selectedDepartment) return;

    setJoining(selectedService.ServiceID);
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
        }, 3000);
      } else {
        toast.error(data.message || "Failed to join queue");
      }
    } catch (error) {
      console.error("Failed to join queue:", error);
      toast.error("Error joining queue");
    } finally {
      setLoading(false);
      setJoining(null);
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
    if (step === "confirm") {
      setStep("departments");
      setSelectedService(null);
      setSelectedDepartment(null);
    }
  };

  // Filter departments and services based on search
  const filteredDepartments = groupedDepartments
    .map((dept) => ({
      ...dept,
      services: dept.services.filter((service) =>
        service.Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        dept.departmentName.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    }))
    .filter((dept) => dept.services.length > 0);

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
            <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-5 text-center">
              <p className="mb-1 text-xs font-medium uppercase tracking-[0.16em] text-blue-300">
                Ticket Number
              </p>
              <p className="font-mono text-4xl font-black tracking-[0.15em] text-blue-300">
                {activeTicket.ticketNumber}
              </p>
            </div>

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

            <p className="mt-2 text-center text-xs text-slate-400">
              {activeTicket.waiting === 0
                ? "Ikaw na ang susunod."
                : `${activeTicket.waiting} ${
                    activeTicket.waiting === 1 ? "person" : "people"
                  } waiting ahead.`}
            </p>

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
      <div className="space-y-4">
        {/* Back Button */}
        <button
          onClick={goBack}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to queues
        </button>

        <div className="rounded-lg border border-slate-700/40 bg-slate-800/30 p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-50 mb-1">
              Confirm Queue Join
            </h3>
            <p className="text-xs text-slate-400">
              Review your selection before joining the queue.
            </p>
          </div>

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
                <span className="flex items-center gap-2">
                  <svg
                    className="h-4 w-4 animate-spin"
                    fill="none"
                    stroke="currentColor"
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
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          placeholder="Search departments or services..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full rounded-lg border border-slate-700/50 bg-slate-800/50 pl-9 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 transition focus:border-blue-500/50 focus:outline-none focus:ring-1 focus:ring-blue-500/30"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />
            <p className="mt-2 text-xs text-slate-400">Loading queues...</p>
          </div>
        </div>
      ) : filteredDepartments.length === 0 ? (
        <div className="rounded-lg border border-slate-700/50 bg-slate-800/30 p-6 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-500 mb-2" />
          <p className="text-sm text-slate-400">
            {searchTerm ? "No queues match your search" : "No departments available"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDepartments.map((dept) => (
            <div
              key={dept.departmentId}
              className="rounded-lg border border-slate-700/40 bg-slate-800/30 overflow-hidden"
            >
              {/* Department Header */}
              <button
                onClick={() =>
                  setExpandedDept(
                    expandedDept === dept.departmentId ? null : dept.departmentId
                  )
                }
                className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-slate-800/50 transition"
              >
                <div className="flex-1 text-left">
                  <h3 className="font-semibold text-sm text-slate-50">
                    {dept.departmentName}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {dept.services.length} service{dept.services.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <div
                  className={`transition ${
                    expandedDept === dept.departmentId ? "rotate-180" : ""
                  }`}
                >
                  <svg
                    className="h-4 w-4 text-slate-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 14l-7 7m0 0l-7-7m7 7V3"
                    />
                  </svg>
                </div>
              </button>

              {/* Services List */}
              {expandedDept === dept.departmentId && (
                <div className="border-t border-slate-700/30 divide-y divide-slate-700/30">
                  {dept.services.map((service) => (
                    <div
                      key={service.ServiceID}
                      className="px-3.5 py-3 flex items-center justify-between hover:bg-slate-800/40 transition"
                    >
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-slate-100">
                          {service.Name}
                        </h4>
                        <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                          <span className="text-[11px] text-slate-400">
                            Prefix: {service.Prefix}
                          </span>
                        </div>
                      </div>

                      {/* Join Button */}
                      <Button
                        onClick={() =>
                          handleServiceSelect(
                            service,
                            departments.find((d) => d.departmentId === dept.departmentId)!
                          )
                        }
                        disabled={availableCredits <= 0}
                        size="sm"
                        className="ml-2 bg-blue-600 hover:bg-blue-700 text-white h-8 text-xs whitespace-nowrap"
                      >
                        Join
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Credits Info */}
      <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-blue-300">Credits Available</p>
            <p className="text-sm font-semibold text-blue-200 mt-0.5">
              {availableCredits} / 10
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-blue-300">1 credit per queue</p>
            <p className="text-[10px] text-blue-400 mt-1">Resets daily at midnight</p>
          </div>
        </div>
      </div>
    </div>
  );
}