"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Save, X, Trash2 } from "lucide-react";

export default function EditDepartmentPage() {
  const { id } = useParams();
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);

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
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );

  return (
    <div className="max-w-3xl mx-auto">
      <Toaster position="top-center" />

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Edit Department</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Update department information
        </p>
      </div>

      {/* Form Card */}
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
                />
                <p className="text-xs text-muted-foreground mt-1">
                  The name of this department
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border rounded-b-lg flex items-center justify-between">
          <button
            onClick={() => setShowDeleteModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-destructive text-white rounded-lg hover:bg-destructive/90 transition-colors font-medium"
          >
            <Trash2 className="w-4 h-4" />
            Delete Department
          </button>

          <div className="flex gap-3">
            <button
              onClick={() => router.push("/department/departments")}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
            <button
              onClick={handleUpdate}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm"
            >
              <Save className="w-4 h-4" />
              Save Changes
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-50 p-4">
          <div className="bg-card border border-border rounded-lg shadow-2xl w-full max-w-md">
            <div className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-destructive/10 rounded-full">
                  <Trash2 className="w-6 h-6 text-destructive" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-foreground">
                    Delete Department?
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <p className="text-sm text-foreground mb-5">
                Are you sure you want to delete{" "}
                <span className="font-semibold">{name}</span>? This will affect
                all associated services.
              </p>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="px-5 py-2.5 bg-destructive text-white rounded-lg hover:bg-destructive/90 transition-colors font-medium"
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
