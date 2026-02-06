// src/components/student/virtual-queue.tsx
"use client";
import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, X, Search, Sparkles, Users, Clock, Zap, TrendingUp } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
  isSuspended?: boolean;
  suspendedUntil?: Date | string | null;
}

interface DepartmentGroup {
  departmentId: number;
  departmentName: string;
  services: Service[];
}

export function VirtualQueue({ userId, availableCredits, isSuspended, suspendedUntil }: VirtualQueueProps) {
  const [step, setStep] = useState<"departments" | "confirm">("departments");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [groupedDepartments, setGroupedDepartments] = useState<DepartmentGroup[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTicket, setActiveTicket] = useState<ActiveTicket | null>(null);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedDepts, setExpandedDepts] = useState<Set<number>>(new Set());
  const [joining, setJoining] = useState(false);

  // Real-time state
  const [currentCredits, setCurrentCredits] = useState(availableCredits);
  const [currentIsSuspended, setCurrentIsSuspended] = useState(isSuspended);
  const [currentSuspendedUntil, setCurrentSuspendedUntil] = useState(suspendedUntil);

  // Poll for status updates (credits & suspension)
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch("/api/student/status");
        const data = await res.json();
        if (data.status === "success") {
          setCurrentCredits(data.data.credits);
          setCurrentIsSuspended(data.data.isSuspended);
          setCurrentSuspendedUntil(data.data.suspendedUntil);
        }
      } catch (err) {
        console.error("Failed to check status", err);
      }
    };

    // Initial check
    checkStatus();

    const interval = setInterval(checkStatus, 5000); // Check every 5 seconds
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadDepartments();
  }, []);

  const loadDepartments = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/departments");
      const data = await res.json();
      setDepartments(data.departments || []);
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
          preferredPrefix: data.preferredPrefix || selectedService.PreferredPrefix || selectedService.Prefix,
          serviceName: selectedService.Name,
          departmentName: selectedDepartment.name,
          position: data.waiting,
          waiting: waitingAhead,
          queueId: data.queueId,
          createdAt: new Date().toISOString(),
        });
        setShowSuccessDialog(true);
        toast.success("✨ Successfully joined queue!");
        
        if (typeof window !== "undefined" && (window as any).refreshRecentTickets) {
          (window as any).refreshRecentTickets();
        }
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
    setExpandedDepts(new Set());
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

  const filteredDepartments = useMemo(() => {
    return groupedDepartments
      .map((dept) => ({
        ...dept,
        services: dept.services.filter(
          (service) =>
            service.Name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            dept.departmentName.toLowerCase().includes(searchTerm.toLowerCase())
        ),
      }))
      .filter((dept) => dept.services.length > 0);
  }, [groupedDepartments, searchTerm]);

  // SUCCESS DIALOG - Enhanced with animations and gradients
  if (showSuccessDialog && activeTicket) {
    const fullTicketNumber = `${activeTicket.preferredPrefix}${activeTicket.ticketNumber}`;
    const isNearTurn = activeTicket.waiting <= 3;
    
    return (
      <Dialog open={showSuccessDialog} onOpenChange={(open) => !open && resetFlow()}>
        <DialogContent className="sm:max-w-lg border-0 bg-gradient-to-br from-emerald-50 via-white to-blue-50 dark:from-emerald-950/40 dark:via-background dark:to-blue-950/40 overflow-hidden w-[95vw] sm:w-full rounded-xl sm:rounded-2xl p-3 sm:p-6">
          {/* Animated background decoration */}
          <div className="absolute inset-0 bg-grid-slate-100 dark:bg-grid-slate-800/20 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] dark:[mask-image:linear-gradient(0deg,rgba(255,255,255,0.1),rgba(255,255,255,0.05))]" style={{backgroundSize: '20px 20px'}} />
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-emerald-400/20 to-blue-400/20 dark:from-emerald-600/10 dark:to-blue-600/10 rounded-full blur-3xl -z-10" />
          
          <DialogHeader className="relative">
            <DialogTitle className="flex items-center gap-2 sm:gap-3 text-lg sm:text-2xl">
              <div className="relative">
                <Sparkles className="h-5 w-5 sm:h-7 sm:w-7 text-emerald-600 dark:text-emerald-400 animate-pulse" />
                <div className="absolute inset-0 h-5 w-5 sm:h-7 sm:w-7 text-emerald-600 dark:text-emerald-400 animate-ping opacity-20">
                  <Sparkles className="h-5 w-5 sm:h-7 sm:w-7" />
                </div>
              </div>
              <span className="bg-gradient-to-r from-emerald-600 to-blue-600 dark:from-emerald-400 dark:to-blue-400 bg-clip-text text-transparent font-bold">
                Queue Joined Successfully
              </span>
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-3 sm:space-y-6 py-3 sm:py-6 relative">
            {/* Ticket Number - Ultra Premium Display */}
            <div className="relative group">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 via-blue-500 to-purple-500 dark:from-emerald-600 dark:via-blue-600 dark:to-purple-600 rounded-2xl blur-xl opacity-50 group-hover:opacity-75 transition-opacity duration-500 animate-pulse" />
              <div className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-white/20 dark:border-white/10 bg-gradient-to-br from-white/90 to-white/70 dark:from-slate-900/90 dark:to-slate-900/70 backdrop-blur-xl p-4 sm:p-10 shadow-2xl">
                <div className="text-[10px] sm:text-sm font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1 sm:mb-3 flex items-center gap-2">
                  <Zap className="h-3 w-3 sm:h-4 sm:w-4" />
                  Your Ticket
                  <Zap className="h-3 w-3 sm:h-4 sm:w-4" />
                </div>
                <div className="text-3xl sm:text-7xl font-black tracking-tighter bg-gradient-to-br from-emerald-600 via-blue-600 to-purple-600 dark:from-emerald-400 dark:via-blue-400 dark:to-purple-400 bg-clip-text text-transparent drop-shadow-lg">
                  {fullTicketNumber}
                </div>
                <div className="mt-2 sm:mt-4 flex items-center gap-2 text-[9px] sm:text-xs text-muted-foreground">
                  <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-green-500 animate-pulse" />
                  Active in queue
                </div>
              </div>
            </div>

            {/* Queue Status - Dynamic Cards */}
            <div className="grid grid-cols-2 gap-2 sm:gap-4">
              <div className="relative group overflow-hidden rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 dark:from-blue-600 dark:to-cyan-600 p-[1px] shadow-lg hover:shadow-2xl transition-all duration-300">
                <div className="rounded-xl bg-white dark:bg-slate-900 p-2 sm:p-5 h-full">
                  <div className="text-[10px] sm:text-sm font-semibold text-blue-600 dark:text-blue-400 mb-0.5 sm:mb-2 flex items-center gap-1.5 sm:gap-2">
                    <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" />
                    Position
                  </div>
                  <div className="text-xl sm:text-4xl font-black bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-blue-400 dark:to-cyan-400 bg-clip-text text-transparent">
                    #{activeTicket.position}
                  </div>
                </div>
              </div>
              
              <div className="relative group overflow-hidden rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 dark:from-orange-600 dark:to-amber-600 p-[1px] shadow-lg hover:shadow-2xl transition-all duration-300">
                <div className="rounded-xl bg-white dark:bg-slate-900 p-2 sm:p-5 h-full">
                  <div className="text-[10px] sm:text-sm font-semibold text-orange-600 dark:text-orange-400 mb-0.5 sm:mb-2 flex items-center gap-1.5 sm:gap-2">
                    <Users className="h-3 w-3 sm:h-4 sm:w-4" />
                    Waiting
                  </div>
                  <div className="text-xl sm:text-4xl font-black bg-gradient-to-r from-orange-600 to-amber-600 dark:from-orange-400 dark:to-amber-400 bg-clip-text text-transparent">
                    {activeTicket.waiting}
                  </div>
                </div>
              </div>
            </div>

            {/* Status Message */}
            {isNearTurn ? (
              <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-yellow-500/20 via-orange-500/20 to-red-500/20 dark:from-yellow-600/20 dark:via-orange-600/20 dark:to-red-600/20 border-2 border-yellow-500/30 dark:border-yellow-600/30 p-2 sm:p-5 shadow-lg animate-pulse">
                <div className="flex gap-2 sm:gap-4">
                  <div className="relative">
                    <Clock className="h-4 w-4 sm:h-6 sm:w-6 text-yellow-600 dark:text-yellow-400" />
                    <div className="absolute inset-0 animate-ping">
                      <Clock className="h-4 w-4 sm:h-6 sm:w-6 text-yellow-600 dark:text-yellow-400 opacity-50" />
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-yellow-900 dark:text-yellow-100 text-xs sm:text-base mb-0.5 sm:mb-1">
                      🔥 Almost Your Turn!
                    </div>
                    <div className="text-[10px] sm:text-sm text-yellow-800 dark:text-yellow-200">
                      Please stay near the counter and be ready to proceed.
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950/30 dark:to-cyan-950/30 border border-blue-200 dark:border-blue-800 p-2 sm:p-4">
                <div className="text-[10px] sm:text-sm text-blue-900 dark:text-blue-100 text-center">
                  {activeTicket.waiting === 0 ? (
                    <span className="font-semibold">🎯 You're next in line!</span>
                  ) : (
                    <span>
                      <span className="font-semibold">{activeTicket.waiting}</span>{" "}
                      {activeTicket.waiting === 1 ? "person" : "people"} ahead of you
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Details - Glass morphism */}
            <div className="space-y-1.5 sm:space-y-3 rounded-xl border border-white/20 dark:border-white/10 bg-white/50 dark:bg-slate-900/50 backdrop-blur-xl p-3 sm:p-5 shadow-xl">
              <div className="flex justify-between items-center pb-1.5 sm:pb-3 border-b border-black/5 dark:border-white/5">
                <span className="text-[10px] sm:text-sm font-medium text-muted-foreground">Department</span>
                <span className="font-bold text-xs sm:text-base text-foreground">{activeTicket.departmentName}</span>
              </div>
              <div className="flex justify-between items-center pb-1.5 sm:pb-3 border-b border-black/5 dark:border-white/5">
                <span className="text-[10px] sm:text-sm font-medium text-muted-foreground">Service</span>
                <span className="font-bold text-xs sm:text-base text-foreground">{activeTicket.serviceName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] sm:text-sm font-medium text-muted-foreground">Joined</span>
                <span className="font-bold text-xs sm:text-base text-foreground">
                  {new Date(activeTicket.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // CONFIRM STEP - Enhanced with gradients
  if (step === "confirm" && selectedService && selectedDepartment) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="flex items-center gap-3 sm:gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={goBack}
            className="h-8 w-8 sm:h-10 sm:w-10 p-0 rounded-full hover:bg-primary/10 hover:text-primary transition-all duration-200 hover:scale-110"
          >
            <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
          <div>
            <h3 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-primary to-purple-600 dark:from-primary dark:to-purple-400 bg-clip-text text-transparent">
              Confirm Queue Entry
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Review your selection carefully</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-card/50 shadow-xl">
          {/* Animated gradient overlay */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 animate-gradient" />
          
          <div className="p-4 sm:p-6 space-y-3 sm:space-y-5">
            <div className="group">
              <div className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-primary mb-1 sm:mb-2 flex items-center gap-1.5 sm:gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                Department
              </div>
              <div className="text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                {selectedDepartment.name}
              </div>
            </div>

            <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />

            <div className="group">
              <div className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-primary mb-1 sm:mb-2 flex items-center gap-1.5 sm:gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                Service
              </div>
              <div className="text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                {selectedService.Name}
              </div>
            </div>

            {selectedService.Instructions && (
              <>
                <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />
                <div>
                  <div className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-primary mb-2 sm:mb-3 flex items-center gap-1.5 sm:gap-2">
                    <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    Instructions
                  </div>
                  <div className="text-xs sm:text-sm text-muted-foreground leading-relaxed bg-muted/50 rounded-lg p-3 sm:p-4">
                    {selectedService.Instructions}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="bg-gradient-to-r from-primary/5 via-purple-500/5 to-primary/5 px-4 sm:px-6 py-3 sm:py-5 border-t border-border">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs sm:text-sm font-bold text-foreground">Credit Usage</div>
                <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                  {currentCredits} credits remaining today
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-primary to-purple-600 dark:from-primary dark:to-purple-400 bg-clip-text text-transparent">
                  1
                </div>
                <div className="text-[10px] sm:text-xs text-muted-foreground">credit</div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={goBack}
            disabled={loading || joining}
            className="flex-1 h-10 sm:h-12 font-semibold hover:scale-105 transition-transform"
          >
            Cancel
          </Button>
          <Button
            onClick={handleJoinQueue}
            disabled={loading || joining || currentCredits <= 0 || !!currentIsSuspended}
            className="flex-1 h-10 sm:h-12 font-semibold bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200"
          >
            {loading || joining ? (
              <>
                <div className="h-3.5 w-3.5 sm:h-4 sm:w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Joining...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-2" />
                Join Queue
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  // MAIN VIEW - Maximum visual impact
  return (
    <div className="space-y-4 sm:space-y-5">
      {currentIsSuspended && (
        <div className="relative overflow-hidden rounded-xl border border-destructive/50 bg-destructive/10 p-4 sm:p-6">
          <div className="flex items-start gap-4">
            <div className="rounded-full bg-destructive/20 p-2 sm:p-3">
              <Users className="h-5 w-5 sm:h-6 sm:w-6 text-destructive" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-destructive">
                Account Suspended
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-destructive/80">
                You are currently suspended from joining queues due to excessive no-shows.
                {currentSuspendedUntil && (
                  <span className="block mt-1 font-semibold">
                    Suspension lifts on: {new Date(currentSuspendedUntil).toLocaleDateString()} at {new Date(currentSuspendedUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Search with glow effect */}
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-purple-600/20 rounded-xl blur-lg opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
        <div className="relative">
          <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <input
            type="text"
            placeholder="Search departments or services..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border-2 border-border bg-background/50 backdrop-blur-sm py-2.5 sm:py-3.5 pl-9 sm:pl-12 pr-9 sm:pr-12 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/20 transition-all duration-200"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full p-1 transition-all duration-200 hover:scale-110"
            >
              <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-10 sm:py-16">
          <div className="relative">
            <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-full border-4 border-muted animate-spin border-t-primary" />
            <div className="absolute inset-0 h-12 w-12 sm:h-16 sm:w-16 rounded-full border-4 border-transparent border-t-purple-600 animate-spin" style={{animationDirection: 'reverse', animationDuration: '1s'}} />
          </div>
          <div className="text-xs sm:text-sm font-semibold text-muted-foreground mt-3 sm:mt-4 animate-pulse">
            Loading queues...
          </div>
        </div>
      ) : filteredDepartments.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-border bg-gradient-to-br from-muted/30 to-muted/10 p-10 sm:p-16 text-center">
          <div className="text-muted-foreground mb-3 sm:mb-4 inline-block">
            <Users className="h-12 w-12 sm:h-16 sm:w-16 opacity-20" />
          </div>
          <div className="text-base sm:text-lg font-bold text-foreground mb-1.5 sm:mb-2">
            {searchTerm ? "No matches found" : "No departments available"}
          </div>
          {searchTerm && (
            <div className="text-xs sm:text-sm text-muted-foreground">
              Try adjusting your search terms
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5 sm:space-y-3">
          {filteredDepartments.map((dept) => {
            const isExpanded = expandedDepts.has(dept.departmentId);
            return (
              <div
                key={dept.departmentId}
                className="group relative overflow-hidden rounded-xl border border-border bg-card shadow-md hover:shadow-xl transition-all duration-300"
              >
                {/* Gradient border animation on hover */}
                <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/5 to-purple-600/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <button
                  onClick={() => toggleDepartment(dept.departmentId)}
                  className="relative flex w-full items-center justify-between px-3 py-3 sm:px-6 sm:py-5 text-left transition-colors"
                >
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="h-8 w-8 sm:h-12 sm:w-12 rounded-xl bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                      <span className="text-sm sm:text-xl font-black text-white">
                        {dept.departmentName.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <div className="font-bold text-sm sm:text-lg text-foreground group-hover:text-primary transition-colors">
                        {dept.departmentName}
                      </div>
                      <div className="text-[9px] sm:text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                        <div className="h-1 w-1 sm:h-1.5 sm:w-1.5 rounded-full bg-green-500 animate-pulse" />
                        {dept.services.length} service{dept.services.length !== 1 ? "s" : ""} available
                      </div>
                    </div>
                  </div>
                  <div
                    className={`text-muted-foreground transition-all duration-300 ${
                      isExpanded ? "rotate-90 text-primary" : ""
                    }`}
                  >
                    <svg className="h-4 w-4 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </button>

                {isExpanded && (
                  <div className="relative border-t border-border bg-gradient-to-br from-muted/30 to-muted/10 px-3 py-2.5 sm:px-6 sm:py-4 space-y-1.5 sm:space-y-3">
                    {dept.services.map((service, idx) => (
                      <div
                        key={service.ServiceID}
                        className="group/service relative overflow-hidden rounded-xl bg-card border border-border p-2 sm:p-5 hover:border-primary/50 hover:shadow-lg transition-all duration-300"
                        style={{
                          animationDelay: `${idx * 50}ms`,
                          animation: 'slideIn 0.3s ease-out forwards',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2 sm:gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 sm:gap-3 mb-0.5 sm:mb-2">
                              <span className="inline-flex items-center justify-center h-5 sm:h-7 px-2 sm:px-3 rounded-lg bg-gradient-to-r from-primary to-purple-600 text-white text-[9px] sm:text-xs font-black shadow-md">
                                {getDisplayPrefix(service)}
                              </span>
                              <span className="font-bold text-xs sm:text-base text-foreground truncate group-hover/service:text-primary transition-colors">
                                {service.Name}
                              </span>
                            </div>
                            {service.Instructions && (
                              <p className="text-[9px] sm:text-xs text-muted-foreground mt-1 sm:mt-2 line-clamp-2 leading-relaxed">
                                {service.Instructions}
                              </p>
                            )}
                          </div>
                          <Button
                            onClick={() =>
                              handleServiceSelect(
                                service,
                                departments.find((d) => d.departmentId === dept.departmentId)!
                              )
                            }
                            disabled={currentCredits <= 0 || !!currentIsSuspended}
                            size="sm"
                            className="shrink-0 h-7 sm:h-9 px-2 sm:px-5 text-[9px] sm:text-xs font-bold bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 shadow-md hover:shadow-lg hover:scale-105 transition-all duration-200"
                          >
                            <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 mr-1 sm:mr-1.5" />
                            Join
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Credits Footer - Premium design */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary via-purple-600 to-primary p-[1px] shadow-xl">
        <div className="rounded-2xl bg-card p-3 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs sm:text-base font-bold text-foreground flex items-center gap-1.5 sm:gap-2">
                <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                Credits Available
              </div>
              <div className="text-[9px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1">
                Resets daily at midnight
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl sm:text-4xl font-black bg-gradient-to-r from-primary to-purple-600 dark:from-primary dark:to-purple-400 bg-clip-text text-transparent">
                {currentCredits}
              </div>
              <div className="text-[9px] sm:text-xs text-muted-foreground font-semibold">
                / 5 credits
              </div>
            </div>
          </div>
          
          {/* Progress bar */}
          <div className="mt-3 sm:mt-4 h-1.5 sm:h-2 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full bg-gradient-to-r from-primary to-purple-600 transition-all duration-1000 ease-out`}
              style={{ width: `${(currentCredits / 5) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes gradient {
          0%, 100% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
        }
        
        .animate-gradient {
          background-size: 200% 200%;
          animation: gradient 3s ease infinite;
        }
      `}</style>
    </div>
  );
}

export default VirtualQueue;