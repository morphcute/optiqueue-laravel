"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Save, X, Trash2 } from "lucide-react";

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
          // ✅ FIXED: Map API response to form state
          setService({
            ServiceID: data.service?.ServiceID,
            departmentId: data.service?.departmentId,
            Name: data.service?.Name || "",
            serviceName: data.service?.Name || "",           // Form field
            instructions: data.service?.Instructions || "",   // Form field  
            prefix: data.service?.Prefix || "",              // Form field
            defaultNumber: data.service?.DefaultNumber || 1000, // ✅ Added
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
      // ✅ FIXED: Send correct API field names
      const res = await fetch(`/api/services/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departmentId: service.departmentId,
          Name: service.serviceName,              // API expects Name
          Instructions: service.instructions,     // API expects Instructions
          Prefix: service.prefix,                 // API expects Prefix
          DefaultNumber: service.defaultNumber,   // ✅ Added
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
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );

  return (
    <div className="w-full">
      <Toaster position="top-center" />

      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 lg:px-0">
        {/* Header */}
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Edit Service
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Update service information and settings
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-card border border-border rounded-lg shadow-md">
          {/* Service Information Section */}
          <div className="p-4 sm:p-6 space-y-5">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4 pb-2 border-b border-border">
                Service Information
              </h2>

              <div className="space-y-4">
                {/* Department */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Department <span className="text-destructive">*</span>
                  </label>
                  <select
                    value={service?.departmentId || ""}
                    onChange={(e) =>
                      setService({
                        ...service,
                        departmentId: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                  >
                    <option value="">-- Select Department --</option>
                    {departments.map((dept) => (
                      <option
                        key={dept.departmentId}
                        value={dept.departmentId}
                      >
                        {dept.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground mt-1">
                    The department this service belongs to
                  </p>
                </div>

                {/* Service Name */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Service Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    value={service?.serviceName || ""}
                    onChange={(e) =>
                      setService({ ...service, serviceName: e.target.value })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    placeholder="Enter service name"
                  />
                </div>

                {/* Prefix */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Queue Prefix
                  </label>
                  <input
                    type="text"
                    value={service?.prefix || ""}
                    onChange={(e) =>
                      setService({ ...service, prefix: e.target.value })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    placeholder="e.g., A, B, SVC"
                    maxLength={5}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Prefix for queue numbers (e.g., A-001, B-002)
                  </p>
                </div>

                {/* Default Number ✅ ADDED */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Default Starting Number
                  </label>
                  <input
                    type="number"
                    value={service?.defaultNumber || 1000}
                    onChange={(e) =>
                      setService({
                        ...service,
                        defaultNumber: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    placeholder="1000"
                    min="1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Starting number for queue tickets (e.g., 1000 = A-1000)
                  </p>
                </div>

                {/* Instructions */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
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
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base resize-none"
                    placeholder="Enter special instructions or notes for this service..."
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Optional instructions displayed to staff
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="px-4 sm:px-6 py-3 sm:py-4 bg-muted/30 border-t border-border rounded-b-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <button
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-destructive text-white rounded-lg hover:bg-destructive/90 transition-colors font-medium text-sm sm:text-base"
            >
              <Trash2 className="w-4 h-4" />
              Delete Service
            </button>

            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <button
                onClick={() => router.push("/services/service")}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border text-sm sm:text-base"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm text-sm sm:text-base"
              >
                <Save className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-50 px-3">
          <div className="bg-card border border-border rounded-lg shadow-2xl w-full max-w-md">
            <div className="p-5 sm:p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-destructive/10 rounded-full">
                  <Trash2 className="w-5 h-5 sm:w-6 sm:h-6 text-destructive" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-semibold text-foreground">
                    Delete Service?
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <p className="text-sm text-foreground mb-4 sm:mb-5">
                Are you sure you want to delete{" "}
                <span className="font-semibold">
                  {service?.serviceName || service?.Name}
                </span>
                ? This will affect all associated queues and counters.
              </p>

              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-end">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 sm:px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="px-4 sm:px-5 py-2.5 bg-destructive text-white rounded-lg hover:bg-destructive/90 transition-colors font-medium text-sm"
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