"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Plus, X, Minus } from "lucide-react";

export default function AddCounterPage() {
  const router = useRouter();
  const [counterName, setCounterName] = useState("");
  const [services, setServices] = useState<any[]>([]);
  const [assignedService, setAssignedService] = useState("");
  const [extraServices, setExtraServices] = useState<string[]>([]);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await fetch("/api/services");
        const data = await res.json();
        setServices(data.services || []);
      } catch (err) {
        console.error("Error fetching services:", err);
        toast.error("Failed to load services");
      }
    };
    fetchServices();
  }, []);

  // Collect all selected services
  const selectedServices = [assignedService, ...extraServices].filter(Boolean);

  // Prevent duplicates in dropdowns
  const getAvailableServices = (currentValue?: string) => {
    return services.filter(
      (s) =>
        !selectedServices.includes(String(s.serviceId)) ||
        String(s.serviceId) === String(currentValue)
    );
  };

  const handleAdd = async () => {
    if (!counterName.trim()) {
      toast.error("Counter name is required");
      return;
    }

    try {
      const res = await fetch("/api/counters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          counterName,
          assignedService: parseInt(assignedService) || 0,
          extraServices: extraServices.map((s) => parseInt(s) || 0),
        }),
      });

      if (res.ok) {
        toast.success("✅ Counter added successfully");
        setTimeout(() => router.push("/counter/counters"), 1500);
      } else {
        const error = await res.json();
        toast.error(error.error || "Failed to add counter");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error adding counter");
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <Toaster position="top-center" />

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-foreground">Add Counter</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Create a new service counter with assigned services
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
                  value={counterName}
                  onChange={(e) => setCounterName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
                  placeholder="Enter counter name (e.g., Counter 1)"
                />
              </div>

              {/* Main Service */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Main Service
                </label>
                <select
                  value={assignedService}
                  onChange={(e) => setAssignedService(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
                >
                  <option value="">-- No Service Assigned --</option>
                  {getAvailableServices().map((s) => (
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
        <div className="px-6 py-4 bg-muted/30 border-t border-border rounded-b-lg flex items-center justify-end gap-3">
          <button
            onClick={() => router.push("/counter/counters")}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border"
          >
            <X className="w-4 h-4" />
            Cancel
          </button>
          <button
            onClick={handleAdd}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Counter
          </button>
        </div>
      </div>
    </div>
  );
}
