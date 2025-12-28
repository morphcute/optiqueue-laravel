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

  // Modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Fetch counter + services
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(`/api/counters/${id}`);
        const data = await res.json();
        setCounter(data.counter);

        const extras: string[] = [];
        if (data.counter.AssignedService1)
          extras.push(String(data.counter.AssignedService1));
        if (data.counter.AssignedService2)
          extras.push(String(data.counter.AssignedService2));
        if (data.counter.AssignedService3)
          extras.push(String(data.counter.AssignedService3));
        setExtraServices(extras);

        const resServices = await fetch("/api/services");
        const dataServices = await resServices.json();
        setServices(dataServices.services || []);
      } catch (err) {
        console.error("Error fetching data:", err);
        toast.error("Failed to load counter data");
      }
    };
    fetchData();
  }, [id]);

  // Collect all selected services (main + extras)
  const selectedServices = [
    String(counter?.AssignedService || ""),
    ...extraServices.map(String),
  ].filter(Boolean);

  // Prevent duplicates in dropdowns
  const getAvailableServices = (currentValue?: string) => {
    return services.filter(
      (s) =>
        !selectedServices.includes(String(s.serviceId)) ||
        String(s.serviceId) === String(currentValue)
    );
  };

  const handleUpdate = async () => {
    if (!counter.counterName?.trim()) {
      toast.error("Counter name is required");
      return;
    }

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
        setTimeout(() => router.push("/counter/counters"), 1500);
      } else {
        const err = await res.json();
        toast.error(err.error || "Failed to update counter");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error updating counter");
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
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );

  return (
    <div className="max-w-3xl mx-auto">
      <Toaster position="top-center" />

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Edit Counter</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Update counter information and assigned services
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-card border border-border rounded-lg shadow-md">
        {/* Counter Information Section */}
        <div className="p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4 pb-2 border-b border-border">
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
                  className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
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
                  className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
                >
                  <option value="">-- No Service Assigned --</option>
                  {services.map((s) => (
                    <option key={s.serviceId} value={s.serviceId}>
                      {s.serviceName}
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
          <div className="pt-4">
            <h2 className="text-lg font-semibold text-foreground mb-4 pb-2 border-b border-border">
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
                      className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
                    >
                      <option value="">-- Select Service --</option>
                      {getAvailableServices(svc).map((s) => (
                        <option key={s.serviceId} value={s.serviceId}>
                          {s.serviceName}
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
                    <Minus className="w-5 h-5" />
                  </button>
                </div>
              ))}

              {/* Add Service Button */}
              {extraServices.length < 3 && (
                <button
                  onClick={() => setExtraServices([...extraServices, ""])}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border"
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
        <div className="px-6 py-4 bg-muted/30 border-t border-border rounded-b-lg flex items-center justify-between">
          <button
            onClick={() => setShowDeleteModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-destructive text-white rounded-lg hover:bg-destructive/90 transition-colors font-medium"
          >
            <Trash2 className="w-4 h-4" />
            Delete Counter
          </button>

          <div className="flex gap-3">
            <button
              onClick={() => router.push("/counter/counters")}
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
                    Delete Counter?
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    This action cannot be undone
                  </p>
                </div>
              </div>

              <p className="text-sm text-foreground mb-5">
                Are you sure you want to delete{" "}
                <span className="font-semibold">{counter.counterName}</span>?
                This will remove all associated data.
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
