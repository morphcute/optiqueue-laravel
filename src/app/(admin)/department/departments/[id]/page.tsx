"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Save, X, Trash2, Building2, AlertTriangle, PenLine } from "lucide-react";

export default function EditDepartmentPage() {
  const { id } = useParams();
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Fetch department
  useEffect(() => {
    async function fetchDepartment() {
      try {
        const res = await fetch(`/api/departments/${id}`);
        if (!res.ok) throw new Error("Failed to fetch department");
        const data = await res.json();
        setName(data.name);
      } catch (err) {
        console.error(err);
        toast.error("Failed to load department");
      } finally {
        setLoading(false);
      }
    }
    if (id) fetchDepartment();
  }, [id]);

  async function handleUpdate() {
    if (!name.trim()) {
      toast.error("Department name is required");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/departments/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, status: "Active" }),
      });
      
      if (res.ok) {
        toast.success("Department updated successfully");
        setTimeout(() => router.push("/department/departments"), 1500);
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to update department");
      }
    } catch (err) {
      console.error("Update failed", err);
      toast.error("Error updating department");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    try {
      const res = await fetch(`/api/departments/${id}`, {
        method: "DELETE",
      });
      
      if (res.ok) {
        toast.success("Department deleted successfully");
        setTimeout(() => router.push("/department/departments"), 1500);
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to delete department");
      }
    } catch (err) {
      console.error("Delete failed", err);
      toast.error("Error deleting department");
    } finally {
      setShowDeleteModal(false);
    }
  }

  if (loading)
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-500 dark:text-slate-400 text-sm">Loading department...</p>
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
              Edit Department
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Update department information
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
          <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-sky-500/5 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-cyan-500/5 blur-3xl" />
          
          <div className="relative z-10 space-y-8">
            {/* Department Information */}
            <div className="space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-white/5">
                <div className="p-2 bg-sky-500/10 rounded-lg">
                  <Building2 className="w-5 h-5 text-sky-500 dark:text-sky-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Department Information
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Basic details for this department
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Department Name <span className="text-red-500 dark:text-red-400">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500/50 transition-all hover:bg-slate-50 dark:hover:bg-slate-950/80"
                    placeholder="Enter department name"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 dark:text-slate-400">
                    <Building2 className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-500">
                  The unique name of this department
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-6 border-t border-slate-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                onClick={() => setShowDeleteModal(true)}
                className="flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20 hover:text-red-700 dark:hover:text-red-300 transition-all font-medium text-sm border border-red-500/10"
              >
                <Trash2 className="w-4 h-4" />
                Delete Department
              </button>

              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <button
                  onClick={() => router.push("/department/departments")}
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/50 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-all font-medium text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdate}
                  disabled={saving}
                  className="w-full sm:w-auto relative group overflow-hidden px-8 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium text-sm shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {saving ? (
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
                    Delete Department?
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <p className="text-slate-600 dark:text-slate-300 mb-8 leading-relaxed">
                Are you sure you want to delete{" "}
                <span className="font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-md">{name}</span>? 
                This will affect all associated services.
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
                  Delete Department
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
