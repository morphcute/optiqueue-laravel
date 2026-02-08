"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Plus, X, Minus, ClipboardList, CheckCircle2 } from "lucide-react";

export default function AddCounterPage() {
  const router = useRouter();
  const [counterName, setCounterName] = useState("");
  const [services, setServices] = useState<any[]>([]);
  const [assignedService, setAssignedService] = useState<string>("");
  const [extraServices, setExtraServices] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await fetch("/api/services");
        const data = await res.json();
        const serviceList = data.services || [];
        setServices(Array.isArray(serviceList) ? serviceList : []);

        if (!serviceList || serviceList.length === 0) {
          toast.error("No services available");
        }
      } catch (err) {
        console.error("Error fetching services:", err);
        toast.error("Failed to load services");
      }
    };
    fetchServices();
  }, []);

  const getServiceName = (serviceId: string) => {
    if (!serviceId) return "";
    const service = services.find((s) => String(s.ServiceID) === serviceId);
    return service?.Name || "";
  };

  const selectedServices = [assignedService, ...extraServices].filter(Boolean);

  const getAvailableServices = (currentValue?: string) => {
    if (currentValue) {
      return services;
    }
    return services.filter(
      (s) => !selectedServices.includes(String(s.ServiceID))
    );
  };

  const handleAdd = async () => {
    if (!counterName.trim()) {
      toast.error("Counter name is required");
      return;
    }

    if (!assignedService) {
      toast.error("Main service is required");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/counters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          counterName,
          assignedService,
          extraServices: extraServices.filter((s) => s),
        }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success("✅ Counter added successfully");
        setTimeout(() => router.push("/counter/counters"), 1500);
      } else {
        toast.error(data.error || data.details || "Failed to add counter");
      }
    } catch (err) {
      console.error("Error:", err);
      toast.error("Error adding counter");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
      <Toaster position="top-center" />

      <div className="w-full max-w-4xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
              Add Counter
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Create a new service counter with assigned services
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-xl">
            <ClipboardList className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-primary">New Counter</span>
          </div>
        </div>

        {/* Main Form Card */}
        <div className="relative overflow-hidden rounded-2xl bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 sm:p-8 backdrop-blur-xl transition-all">
          {/* Background Glows - Adjusted for light/dark */}
          <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-emerald-500/5 blur-3xl" />
          
          <div className="relative z-10 space-y-8">
            {/* Counter Information */}
            <div className="space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-white/5">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <ClipboardList className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Counter Information
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Basic details and primary service assignment
                  </p>
                </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                {/* Counter Name */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Counter Name <span className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={counterName}
                    onChange={(e) => setCounterName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80"
                    placeholder="e.g. Counter 01"
                  />
                </div>

                {/* Main Service */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Main Service <span className="text-red-500 dark:text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={assignedService}
                      onChange={(e) => setAssignedService(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80 appearance-none"
                    >
                      <option value="" className="bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400">Select Main Service</option>
                      {services.length > 0 ? (
                        getAvailableServices().map((s, idx) => (
                          <option
                            key={`main-${s.ServiceID}-${idx}`}
                            value={String(s.ServiceID)}
                            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                          >
                            {s.Name}
                          </option>
                        ))
                      ) : (
                        <option disabled className="bg-white dark:bg-slate-900">No services available</option>
                      )}
                    </select>
                    {/* Custom Arrow */}
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 dark:text-slate-400">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                    </div>
                  </div>
                  {assignedService && (
                    <div className="flex items-center gap-2 mt-2 text-xs text-emerald-600 dark:text-emerald-400/90 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/10 rounded-lg w-fit">
                      <CheckCircle2 className="w-3 h-3" />
                      Selected: {getServiceName(assignedService)}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Additional Services */}
            <div className="space-y-6 pt-2">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-white/5">
                <div className="p-2 bg-indigo-500/10 rounded-lg">
                  <Plus className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Additional Services
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Optional services handled by this counter (Max 3)
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {extraServices.map((svc, i) => (
                  <div key={i} className="flex items-center gap-3 group animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex-1 relative">
                      <select
                        value={svc}
                        onChange={(e) => {
                          const updated = [...extraServices];
                          updated[i] = e.target.value;
                          setExtraServices(updated);
                        }}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80 appearance-none"
                      >
                        <option value="" className="bg-white dark:bg-slate-900">Select Service</option>
                        {getAvailableServices(svc).map((s, idx) => (
                          <option
                            key={`extra-${i}-${s.ServiceID}-${idx}`}
                            value={String(s.ServiceID)}
                            className="bg-white dark:bg-slate-900"
                          >
                            {s.Name}
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 dark:text-slate-400">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        const updated = extraServices.filter((_, idx) => idx !== i);
                        setExtraServices(updated);
                      }}
                      className="p-3 bg-red-500/10 text-red-500 dark:text-red-400 rounded-xl hover:bg-red-500/20 transition-all hover:scale-105 border border-red-500/10"
                      title="Remove service"
                    >
                      <Minus className="w-5 h-5" />
                    </button>
                  </div>
                ))}

                {extraServices.length < 3 && (
                  <button
                    onClick={() => setExtraServices([...extraServices, ""])}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-600 dark:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-xl transition-all border border-indigo-500/10"
                  >
                    <Plus className="w-4 h-4" />
                    Add Another Service
                  </button>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="pt-6 mt-8 border-t border-slate-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-end gap-3">
              <button
                onClick={() => router.push("/counter/counters")}
                disabled={loading}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-all font-medium text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleAdd}
                disabled={loading}
                className="w-full sm:w-auto relative group overflow-hidden px-8 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Create Counter</span>
                    </>
                  )}
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
