"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Save, X, Trash2, Plus, Minus } from "lucide-react";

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
        <p className="text-muted-foreground text-sm">Loading...</p>
      </div>
    );

  return (
    <div className="w-full">
      <Toaster position="top-center" />
      <div className="mx-auto w-full max-w-3xl px-3 sm:px-4 lg:px-0">
        {/* Header */}
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Edit Counter
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Update counter information and assigned services
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-card border border-border rounded-lg shadow-md">
          {/* Counter Information Section */}
          <div className="p-4 sm:p-6 space-y-5">
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4 pb-2 border-b border-border">
                Counter Information
              </h2>

              <div className="space-y-4">
                {/* Counter Name */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Counter Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    value={counter.counterName || ""}
                    onChange={(e) =>
                      setCounter({ ...counter, counterName: e.target.value })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    placeholder="Enter counter name"
                  />
                </div>

                {/* Main Service */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Main Service
                  </label>
                  <select
                    value={counter.AssignedService || ""}
                    onChange={(e) =>
                      setCounter({ ...counter, AssignedService: e.target.value })
                    }
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                  >
                    <option value="">-- No Service Assigned --</option>
                    {services.map((s) => (
                      <option key={s.ServiceID} value={s.ServiceID}>
                        {s.Name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground mt-1">
                    Primary service for this counter
                  </p>
                </div>
              </div>
            </div>

            {/* Additional Services Section */}
            <div className="pt-2 sm:pt-4">
              <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4 pb-2 border-b border-border">
                Additional Services
              </h2>

              <div className="space-y-3">
                {extraServices.map((svc, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <div className="flex-1">
                      <select
                        value={svc || ""}
                        onChange={(e) => {
                          const updated = [...extraServices];
                          updated[i] = e.target.value;
                          setExtraServices(updated);
                        }}
                        className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                      >
                        <option value="">-- Select Service --</option>
                        {getAvailableServices(svc).map((s) => (
                          <option key={s.ServiceID} value={s.ServiceID}>
                            {s.Name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      onClick={() => {
                        const updated = extraServices.filter(
                          (_, idx) => idx !== i
                        );
                        setExtraServices(updated);
                      }}
                      className="p-2.5 bg-destructive/10 text-destructive rounded-lg hover:bg-destructive/20 transition-colors"
                      title="Remove service"
                    >
                      <Minus className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  </div>
                ))}

                {/* Add Service Button */}
                {extraServices.length < 3 && (
                  <button
                    onClick={() => setExtraServices([...extraServices, ""])}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border text-sm sm:text-base"
                  >
                    <Plus className="w-4 h-4" />
                    Add Additional Service
                  </button>
                )}

                <p className="text-xs text-muted-foreground">
                  You can assign up to 3 additional services to this counter
                </p>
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
              Delete Counter
            </button>

            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <button
                onClick={() => router.push("/counter/counters")}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border text-sm sm:text-base"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
              <button
                onClick={handleUpdate}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm text-sm sm:text-base disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {loading ? "Saving..." : "Save Changes"}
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
                    Delete Counter?
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <p className="text-sm text-foreground mb-4 sm:mb-5">
                Are you sure you want to delete{" "}
                <span className="font-semibold">{counter.counterName}</span>? This
                will remove all associated data.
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