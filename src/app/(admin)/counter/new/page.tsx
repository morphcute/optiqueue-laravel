"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { Plus, X, Minus } from "lucide-react";

export default function AddCounterPage() {
  const router = useRouter();
  const [counterName, setCounterName] = useState("");
  const [services, setServices] = useState<any[]>([]);
  const [assignedService, setAssignedService] = useState<string>("");
  const [extraServices, setExtraServices] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await fetch("/api/services");
        const data = await res.json();
        const serviceList = data.services || [];
        setServices(Array.isArray(serviceList) ? serviceList : []);

        if (!serviceList || serviceList.length === 0) {
          toast.error("No services available");
        }
      } catch (err) {
        console.error("Error fetching services:", err);
        toast.error("Failed to load services");
      }
    };
    fetchServices();
  }, []);

  const getServiceName = (serviceId: string) => {
    if (!serviceId) return "";
    const service = services.find((s) => String(s.ServiceID) === serviceId);
    return service?.Name || "";
  };

  const selectedServices = [assignedService, ...extraServices].filter(Boolean);

  const getAvailableServices = (currentValue?: string) => {
    if (currentValue) {
      return services;
    }
    return services.filter(
      (s) => !selectedServices.includes(String(s.ServiceID))
    );
  };

  const handleAdd = async () => {
    if (!counterName.trim()) {
      toast.error("Counter name is required");
      return;
    }

    if (!assignedService) {
      toast.error("Main service is required");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/counters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          counterName,
          assignedService,
          extraServices: extraServices.filter((s) => s),
        }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success("✅ Counter added successfully");
        setTimeout(() => router.push("/counter/counters"), 1500);
      } else {
        toast.error(data.error || data.details || "Failed to add counter");
      }
    } catch (err) {
      console.error("Error:", err);
      toast.error("Error adding counter");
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
            Add Counter
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Create a new service counter with assigned services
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
                    value={counterName}
                    onChange={(e) => setCounterName(e.target.value)}
                    className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    placeholder="Enter counter name (e.g., Counter 1)"
                  />
                </div>

                {/* Main Service */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Main Service <span className="text-destructive">*</span>
                  </label>
                  <div>
                    {assignedService ? (
                      <div className="mb-2 px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-muted/50 text-foreground text-sm">
                        Selected:{" "}
                        <strong>{getServiceName(assignedService)}</strong>
                      </div>
                    ) : null}
                    <select
                      value={assignedService}
                      onChange={(e) => setAssignedService(e.target.value)}
                      className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                    >
                      <option value="">-- Select Main Service --</option>
                      {services.length > 0 ? (
                        getAvailableServices().map((s, idx) => (
                          <option
                            key={`main-${s.ServiceID}-${idx}`}
                            value={String(s.ServiceID)}
                          >
                            {s.Name}
                          </option>
                        ))
                      ) : (
                        <option disabled>No services available</option>
                      )}
                    </select>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Primary service for this counter (required)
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
                        value={svc}
                        onChange={(e) => {
                          const updated = [...extraServices];
                          updated[i] = e.target.value;
                          setExtraServices(updated);
                        }}
                        className="w-full px-3 sm:px-4 py-2.5 rounded-lg border border-input bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm sm:text-base"
                      >
                        <option value="">-- Select Service --</option>
                        {getAvailableServices(svc).map((s, idx) => (
                          <option
                            key={`extra-${i}-${s.ServiceID}-${idx}`}
                            value={String(s.ServiceID)}
                          >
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
          <div className="px-4 sm:px-6 py-3 sm:py-4 bg-muted/30 border-t border-border rounded-b-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3">
            <button
              onClick={() => router.push("/counter/counters")}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-muted text-foreground rounded-lg hover:bg-muted/80 transition-colors font-medium border border-border text-sm sm:text-base disabled:opacity-50"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium shadow-sm text-sm sm:text-base disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {loading ? "Adding..." : "Add Counter"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
