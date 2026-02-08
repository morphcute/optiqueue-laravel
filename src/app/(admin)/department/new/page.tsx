"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Plus, X, Building2, CheckCircle2 } from "lucide-react";

export default function AddDepartmentPage() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Please enter a department name");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      if (res.ok) {
        toast.success("✅ Department added successfully");
        setTimeout(() => router.push("/department/departments"), 1500);
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to add department");
      }
    } catch (err) {
      toast.error("Error adding department");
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
              Add Department
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Create a new department for your organization
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-xl">
            <Building2 className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium text-primary">New Department</span>
          </div>
        </div>

        {/* Main Form Card */}
        <div className="relative overflow-hidden rounded-2xl bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-6 sm:p-8 backdrop-blur-xl transition-all">
          {/* Background Glows */}
          <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-sky-500/5 blur-3xl" />
          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-indigo-500/5 blur-3xl" />
          
          <div className="relative z-10 space-y-8">
            <form onSubmit={handleSubmit} className="space-y-8">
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
                      Basic details for the new department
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
                      placeholder="Enter department name (e.g. Finance)"
                      required
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500 dark:text-slate-400">
                      <Building2 className="w-4 h-4" />
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-500">
                    A unique name for this department
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-6 border-t border-slate-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => router.push("/department/departments")}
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
                        <span>Add Department</span>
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
