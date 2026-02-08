"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Plus, X, Layers, Building2, FileText, Hash } from "lucide-react";

export default function AddServicePage() {
  const [departments, setDepartments] = useState<any[]>([]);
  const [departmentId, setDepartmentId] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [prefix, setPrefix] = useState("");
  const [defaultNumber, setDefaultNumber] = useState(1000);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Fetch active departments
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await fetch("/api/departments", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setDepartments(
            (data.departments || []).filter((d: any) => d.status === "Active")
          );
        }
      } catch (err) {
        console.error("Error fetching departments", err);
        toast.error("Failed to load departments");
      }
    };
    fetchDepartments();
  }, []);

  // Handle form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!departmentId || !serviceName || !prefix) {
      toast.error("Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departmentId,
          serviceName,
          instructions,
          prefix,
          defaultNumber,
        }),
      });

      if (res.ok) {
        toast.success("✅ Service added successfully");
        setTimeout(() => router.push("/services/service"), 1500);
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to add service");
      }
    } catch (err) {
      toast.error("Error adding service");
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
              Add Service
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Create a new service for queue management
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-xl">
            <Layers className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-primary">New Service</span>
          </div>
        </div>

        {/* Main Form Card */}
        <div className="relative overflow-hidden rounded-2xl bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 sm:p-8 backdrop-blur-xl transition-all">
          {/* Background Glows */}
          <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-emerald-500/5 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-sky-500/5 blur-3xl" />
          
          <div className="relative z-10 space-y-8">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Service Information */}
              <div className="space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-white/5">
                  <div className="p-2 bg-emerald-500/10 rounded-lg">
                    <Layers className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      Service Information
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Basic details and configuration
                    </p>
                  </div>
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                  {/* Department */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Department <span className="text-red-500 dark:text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={departmentId}
                        onChange={(e) => setDepartmentId(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80 appearance-none"
                        required
                      >
                        <option value="" className="bg-white dark:bg-slate-900">-- Select Department --</option>
                        {departments.map((dept) => (
                          <option key={dept.departmentId} value={dept.departmentId} className="bg-white dark:bg-slate-900">
                            {dept.name}
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 dark:text-slate-400">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                      </div>
                    </div>
                  </div>

                  {/* Service Name */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Service Name <span className="text-red-500 dark:text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={serviceName}
                        onChange={(e) => setServiceName(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80"
                        placeholder="Enter service name"
                        required
                      />
                    </div>
                  </div>

                  {/* Queue Prefix */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Queue Prefix <span className="text-red-500 dark:text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={prefix}
                        onChange={(e) => setPrefix(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80 uppercase"
                        placeholder="e.g. A"
                        maxLength={5}
                        required
                      />
                      <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-slate-400" />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-500">
                      Prefix for queue tickets (e.g. A-100)
                    </p>
                  </div>

                  {/* Default Number */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      Starting Number
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={defaultNumber}
                        onChange={(e) => setDefaultNumber(Number(e.target.value))}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80"
                        placeholder="1000"
                        min="1"
                      />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-500">
                      First ticket number (e.g. 1000)
                    </p>
                  </div>
                </div>

                {/* Instructions */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Instructions
                  </label>
                  <textarea
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    rows={4}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80 resize-none"
                    placeholder="Enter special instructions or notes for this service..."
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="pt-6 border-t border-slate-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => router.push("/services/service")}
                  disabled={loading}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-all font-medium text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto relative group overflow-hidden px-8 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {loading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Adding...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Add Service</span>
                      </>
                    )}
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
