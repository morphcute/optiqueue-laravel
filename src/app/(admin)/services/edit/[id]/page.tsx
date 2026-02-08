"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Save, X, Trash2, Layers, Building2, FileText, Hash, PenLine, AlertTriangle } from "lucide-react";

export default function EditServicePage() {
  const router = useRouter();
  const params = useParams();
  const { id } = params as { id: string };

  const [service, setService] = useState<any>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [serviceRes, deptRes] = await Promise.all([
          fetch(`/api/services/${id}`),
          fetch(`/api/departments`),
        ]);

        if (serviceRes.ok) {
          const data = await serviceRes.json();
          setService({
            ServiceID: data.service?.ServiceID,
            departmentId: data.service?.departmentId,
            Name: data.service?.Name || "",
            serviceName: data.service?.Name || "",
            instructions: data.service?.Instructions || "",
            prefix: data.service?.Prefix || "",
            defaultNumber: data.service?.DefaultNumber || 1000,
            status: data.service?.status || "Active",
            departmentName: data.service?.departmentName || "",
          });
        } else {
          toast.error("Failed to load service");
        }

        if (deptRes.ok) {
          const data = await deptRes.json();
          setDepartments(
            (data.departments || []).filter((d: any) => d.status === "Active")
          );
        }
      } catch (err) {
        console.error("Failed to fetch data", err);
        toast.error("Error loading data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handleSave = async () => {
    if (!service?.serviceName?.trim()) {
      toast.error("Service name is required");
      return;
    }

    if (!service?.departmentId) {
      toast.error("Department is required");
      return;
    }

    try {
      const res = await fetch(`/api/services/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departmentId: service.departmentId,
          Name: service.serviceName,
          Instructions: service.instructions,
          Prefix: service.prefix,
          DefaultNumber: service.defaultNumber,
          status: service.status,
        }),
      });

      if (res.ok) {
        toast.success("Service updated successfully");
        setTimeout(() => router.push("/services/service"), 1500);
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to update service");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error updating service");
    }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/services/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Service deleted successfully");
        setTimeout(() => router.push("/services/service"), 1500);
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to delete service");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error deleting service");
    } finally {
      setShowDeleteModal(false);
    }
  };

  if (loading)
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-500 dark:text-slate-400 text-sm">Loading service details...</p>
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
              Edit Service
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Update service information and settings
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-xl">
            <PenLine className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-primary">Edit Mode</span>
          </div>
        </div>

        {/* Main Form Card */}
        <div className="relative overflow-hidden rounded-2xl bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 sm:p-8 backdrop-blur-xl transition-all">
          {/* Background Glows */}
          <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-emerald-500/5 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-sky-500/5 blur-3xl" />
          
          <div className="relative z-10 space-y-8">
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
                      value={service?.departmentId || ""}
                      onChange={(e) =>
                        setService({
                          ...service,
                          departmentId: Number(e.target.value),
                        })
                      }
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80 appearance-none"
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
                      value={service?.serviceName || ""}
                      onChange={(e) =>
                        setService({ ...service, serviceName: e.target.value })
                      }
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80"
                      placeholder="Enter service name"
                    />
                  </div>
                </div>

                {/* Queue Prefix */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Queue Prefix
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={service?.prefix || ""}
                      onChange={(e) =>
                        setService({ ...service, prefix: e.target.value })
                      }
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80 uppercase"
                      placeholder="e.g. A"
                      maxLength={5}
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
                      value={service?.defaultNumber || 1000}
                      onChange={(e) =>
                        setService({
                          ...service,
                          defaultNumber: Number(e.target.value),
                        })
                      }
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
                  value={service?.instructions || ""}
                  onChange={(e) =>
                    setService({
                      ...service,
                      instructions: e.target.value,
                    })
                  }
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80 resize-none"
                  placeholder="Enter special instructions or notes for this service..."
                />
              </div>
            </div>

            {/* Actions */}
            <div className="pt-6 border-t border-slate-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                onClick={() => setShowDeleteModal(true)}
                className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 hover:text-red-700 dark:hover:text-red-300 transition-all font-medium text-sm border border-red-500/10"
              >
                <Trash2 className="w-4 h-4" />
                Delete Service
              </button>

              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <button
                  onClick={() => router.push("/services/service")}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-all font-medium text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="w-full sm:w-auto relative group overflow-hidden px-8 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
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
                    Delete Service?
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <p className="text-slate-600 dark:text-slate-300 mb-8 leading-relaxed">
                Are you sure you want to delete{" "}
                <span className="font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-md">{service?.serviceName || service?.Name}</span>? 
                This will affect all associated queues and counters.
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
                  Delete Service
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
