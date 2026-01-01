"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Plus, X } from "lucide-react";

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
    <div className="w-full">
      <Toaster position="top-center" />

      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 lg:px-0">
        {/* Header */}
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Add Service
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Create a new service for queue management
          </p>
        </div>

        {/* Form Card */}
        <form onSubmit={handleSubmit}>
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
                      value={departmentId}
                      onChange={(e) => setDepartmentId(e.target.value)}
                      className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                      required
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
                      value={serviceName}
                      onChange={(e) => setServiceName(e.target.value)}
                      className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                      placeholder="Enter service name"
                      required
                    />
                  </div>

                  {/* Prefix */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Queue Prefix <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="text"
                      value={prefix}
                      onChange={(e) => setPrefix(e.target.value)}
                      className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                      placeholder="e.g., A, B, SVC"
                      maxLength={5}
                      required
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
                      value={defaultNumber}
                      onChange={(e) => setDefaultNumber(Number(e.target.value))}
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
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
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
            <div className="px-4 sm:px-6 py-3 sm:py-4 bg-muted/30 border-t border-border rounded-b-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => router.push("/services/service")}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border text-sm sm:text-base disabled:opacity-50"
                disabled={loading}
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
                {loading ? "Adding..." : "Add Service"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}