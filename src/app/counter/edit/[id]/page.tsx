"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";

export default function EditCounterPage() {
  const router = useRouter();
  const { id } = useParams();

  const [counter, setCounter] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [extraServices, setExtraServices] = useState<string[]>([]);

  // Fetch counter + services
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(`/api/counters/${id}`);
        const data = await res.json();
        setCounter(data.counter);

        const extras: string[] = [];
        if (data.counter.AssignedService1) extras.push(String(data.counter.AssignedService1));
        if (data.counter.AssignedService2) extras.push(String(data.counter.AssignedService2));
        if (data.counter.AssignedService3) extras.push(String(data.counter.AssignedService3));
        setExtraServices(extras);

        const resServices = await fetch("/api/services");
        const dataServices = await resServices.json();
        setServices(dataServices.services || []);
      } catch (err) {
        console.error("Error fetching data:", err);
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
        String(s.serviceId) === String(currentValue) // keep current selection
    );
  };

  const handleUpdate = async () => {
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
        alert("Counter updated successfully");
        router.push("/counter/counters");
      } else {
        alert("Failed to update counter");
      }
    } catch (err) {
      console.error(err);
      alert("Error updating counter");
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this counter?")) return;
    try {
      const res = await fetch(`/api/counters/${id}`, { method: "DELETE" });
      if (res.ok) {
        alert("Counter deleted");
        router.push("/counter/counters");
      } else {
        alert("Failed to delete counter");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting counter");
    }
  };

  if (!counter) return <p>Loading...</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Edit Counter</h1>

      {/* Counter Name */}
      <div>
        <label className="block font-semibold mb-1">Name</label>
        <input
          type="text"
          value={counter.counterName || ""}
          onChange={(e) => setCounter({ ...counter, counterName: e.target.value })}
          className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-600"
        />
      </div>

      {/* Main Service */}
      <div>
        <label className="block font-semibold mb-1">Main Service</label>
        <select
          value={counter.AssignedService || ""}
          onChange={(e) => setCounter({ ...counter, AssignedService: e.target.value })}
          className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-600"
        >
          <option value="">-- Select Service --</option>
          {services.map((s) => (
            <option key={s.serviceId} value={s.serviceId}>
              {s.serviceName}
            </option>
          ))}
        </select>
      </div>

      {/* Extra Services */}
      {extraServices.map((svc, i) => (
        <div key={i} className="flex items-center gap-2">
          <select
            value={svc || ""}
            onChange={(e) => {
              const updated = [...extraServices];
              updated[i] = e.target.value;
              setExtraServices(updated);
            }}
            className="w-full px-3 py-2 rounded bg-gray-800 text-white border border-gray-600"
          >
            <option value="">-- Select Service --</option>
            {getAvailableServices(svc).map((s) => (
              <option key={s.serviceId} value={s.serviceId}>
                {s.serviceName}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              const updated = extraServices.filter((_, idx) => idx !== i);
              setExtraServices(updated);
            }}
            className="px-3 py-1 bg-red-600 text-white rounded"
          >
            Remove
          </button>
        </div>
      ))}

      {/* Add Service Button */}
      {extraServices.length < 3 && (
        <button
          onClick={() => setExtraServices([...extraServices, ""])}
          className="px-4 py-2 bg-green-600 text-white rounded"
        >
          Add Service
        </button>
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={handleUpdate}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Update
        </button>
        <button
          onClick={() => router.push("/counter/counters")}
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
        >
          Cancel
        </button>
        <button
          onClick={handleDelete}
          className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
