"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Save, X, Trash2, Plus, Minus, ClipboardList, CheckCircle2, AlertTriangle } from "lucide-react";

export default function EditCounterPage() {
  const router = useRouter();
  const { id } = useParams();

  const [counter, setCounter] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [extraServices, setExtraServices] = useState<string[]>([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // ✅ Fetch counter and services
  const fetchCounterData = async () => {
    try {
      const res = await fetch(`/api/counters/${id}`);
      const data = await res.json();
      console.log("Fetched counter:", data.counter); // Debug log
      setCounter(data.counter);

      // ✅ FIXED: Properly extract extra services
      const extras: string[] = [];
      if (data.counter.AssignedService1 && data.counter.AssignedService1 !== 0)
        extras.push(String(data.counter.AssignedService1));
      if (data.counter.AssignedService2 && data.counter.AssignedService2 !== 0)
        extras.push(String(data.counter.AssignedService2));
      if (data.counter.AssignedService3 && data.counter.AssignedService3 !== 0)
        extras.push(String(data.counter.AssignedService3));
      console.log("Extra services:", extras); // Debug log
      setExtraServices(extras);
    } catch (err) {
      console.error("Error fetching counter:", err);
      toast.error("Failed to load counter data");
    }
  };

  // ✅ Fetch services
  const fetchServicesData = async () => {
    try {
      const resServices = await fetch("/api/services");
      const dataServices = await resServices.json();
      setServices(dataServices.services || []);
    } catch (err) {
      console.error("Error fetching services:", err);
      toast.error("Failed to load services");
    }
  };

  useEffect(() => {
    if (id) {
      fetchCounterData();
      fetchServicesData();
    }
  }, [id]);

  const getServiceName = (serviceId: string) => {
    if (!serviceId) return "";
    const service = services.find((s) => String(s.ServiceID) === serviceId);
    return service?.Name || "";
  };

  const selectedServices = [
    String(counter?.AssignedService || ""),
    ...extraServices.map(String),
  ].filter(Boolean);

  const getAvailableServices = (currentValue?: string) => {
    return services.filter(
      (s) =>
        !selectedServices.includes(String(s.ServiceID)) ||
        String(s.ServiceID) === String(currentValue)
    );
  };

  const handleUpdate = async () => {
    if (!counter.counterName?.trim()) {
      toast.error("Counter name is required");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/counters/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          counterName: counter.counterName,
          assignedService: parseInt(counter.AssignedService) || 0,
          extraServices: extraServices.map((s) => parseInt(s) || 0),
        }),
      });

      if (res.ok) {
        toast.success("Counter updated successfully");
        // ✅ REFETCH counter data to update UI
        setExtraServices([]); // Clear extra services first
        await fetchCounterData();
        setTimeout(() => router.push("/counter/counters"), 1500);
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to update counter");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error updating counter");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/counters/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Counter deleted successfully");
        setTimeout(() => router.push("/counter/counters"), 1500);
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to delete counter");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error deleting counter");
    } finally {
      setShowDeleteModal(false);
    }
  };

  if (!counter)
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-500 dark:text-slate-400 text-sm">Loading counter details...</p>
        </div>
      </div>
    );

  return (
    <div className="w-full motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
      <Toaster position="top-center" />

      <div className="w-full max-w-4xl mx-auto space-y-6">
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
              Edit Counter
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Update counter information and assigned services
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-xl">
            <ClipboardList className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-primary">Edit Mode</span>
          </div>
        </div>

        {/* Main Form Card */}
        <div className="relative overflow-hidden rounded-2xl bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 sm:p-8 backdrop-blur-xl transition-all">
          {/* Background Glows */}
          <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-blue-500/5 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-violet-500/5 blur-3xl" />
          
          <div className="relative z-10 space-y-8">
            {/* Counter Information */}
            <div className="space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-white/5">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                  <ClipboardList className="w-5 h-5 text-blue-500 dark:text-blue-400" />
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
                    value={counter.counterName || ""}
                    onChange={(e) =>
                      setCounter({ ...counter, counterName: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80"
                    placeholder="Enter counter name"
                  />
                </div>

                {/* Main Service */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Main Service
                  </label>
                  <div className="relative">
                    <select
                      value={counter.AssignedService || ""}
                      onChange={(e) =>
                        setCounter({ ...counter, AssignedService: e.target.value })
                      }
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80 appearance-none"
                    >
                      <option value="" className="bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400">-- No Service Assigned --</option>
                      {services.map((s) => (
                        <option key={s.ServiceID} value={s.ServiceID} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                          {s.Name}
                        </option>
                      ))}
                    </select>
                    {/* Custom Arrow */}
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 dark:text-slate-400">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                    </div>
                  </div>
                  {counter.AssignedService && (
                    <div className="flex items-center gap-2 mt-2 text-xs text-blue-600 dark:text-blue-400/90 px-3 py-1.5 bg-blue-500/10 border border-blue-500/10 rounded-lg w-fit">
                      <CheckCircle2 className="w-3 h-3" />
                      Selected: {getServiceName(String(counter.AssignedService))}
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
                        value={svc || ""}
                        onChange={(e) => {
                          const updated = [...extraServices];
                          updated[i] = e.target.value;
                          setExtraServices(updated);
                        }}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80 appearance-none"
                      >
                        <option value="" className="bg-white dark:bg-slate-900">Select Service</option>
                        {getAvailableServices(svc).map((s) => (
                          <option key={s.ServiceID} value={s.ServiceID} className="bg-white dark:bg-slate-900">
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
                        const updated = extraServices.filter(
                          (_, idx) => idx !== i
                        );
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
            <div className="pt-6 mt-8 border-t border-slate-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                onClick={() => setShowDeleteModal(true)}
                className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 hover:text-red-700 dark:hover:text-red-300 transition-all font-medium text-sm border border-red-500/10"
              >
                <Trash2 className="w-4 h-4" />
                Delete Counter
              </button>

              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <button
                  onClick={() => router.push("/counter/counters")}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-all font-medium text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdate}
                  disabled={loading}
                  className="w-full sm:w-auto relative group overflow-hidden px-8 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {loading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Save Changes</span>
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

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm z-50 px-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-2xl animate-in zoom-in-95 duration-200 p-6">
             <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-red-500/5 blur-3xl" />
            
            <div className="relative z-10">
              <div className="flex items-center gap-4 mb-6">
                <div className="p-3 bg-red-500/10 rounded-full border border-red-500/10">
                  <AlertTriangle className="w-6 h-6 text-red-500" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    Delete Counter?
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <p className="text-slate-600 dark:text-slate-300 mb-8 leading-relaxed">
                Are you sure you want to delete{" "}
                <span className="font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-md">{counter.counterName}</span>? 
                This will remove all associated data and configuration.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-end">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 transition-all font-medium text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="px-5 py-2.5 rounded-xl bg-red-500 text-white hover:bg-red-600 transition-all font-medium text-sm shadow-lg shadow-red-500/20"
                >
                  Delete Counter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
