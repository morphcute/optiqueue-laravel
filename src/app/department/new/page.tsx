"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Plus, X } from "lucide-react";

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
    <div className="max-w-3xl mx-auto">
      <Toaster position="top-center" />

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Add Department</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Create a new department for your organization
        </p>
      </div>

      {/* Form Card */}
      <form onSubmit={handleSubmit}>
        <div className="bg-card border border-border rounded-lg shadow-md">
          {/* Department Information Section */}
          <div className="p-6 space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-4 pb-2 border-b border-border">
                Department Information
              </h2>

              <div className="space-y-4">
                {/* Department Name */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Department Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
                    placeholder="Enter department name"
                    required
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    A unique name for this department
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="px-6 py-4 bg-muted/30 border-t border-border rounded-b-lg flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => router.push("/department/departments")}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border"
              disabled={loading}
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              {loading ? "Adding..." : "Add Department"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
