"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import TableWrapper from "@/components/ui/table-wrapper";

export default function AddServicePage() {
  const [departments, setDepartments] = useState<any[]>([]);
  const [departmentId, setDepartmentId] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [prefix, setPrefix] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // ✅ Fetch active departments
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await fetch("/api/departments", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          // only Active
          setDepartments(data.departments.filter((d: any) => d.status === "Active"));
        }
      } catch (err) {
        console.error("Error fetching departments", err);
      }
    };
    fetchDepartments();
  }, []);

  // ✅ Handle form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!departmentId || !serviceName || !prefix) {
      return alert("Please fill in all required fields");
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
        }),
      });

      if (res.ok) {
        alert("Service Added");
        router.push("/services/service");
      } else {
        const err = await res.json();
        alert(err.error || "Failed to add service");
      }
    } catch (err) {
      alert("Error adding service");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Add Service</h1>

      <form onSubmit={handleSubmit}>
        <TableWrapper headers={["Field", "Value"]} colSpan={2} emptyMessage="">
          {/* Department Dropdown */}
          <tr>
            <td className="px-6 py-4">Department</td>
            <td className="px-6 py-4">
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="px-3 py-2 w-full rounded bg-gray-800 text-white border border-gray-600"
                required
              >
                <option value="">Select a department</option>
                {departments.map((dept) => (
                  <option key={dept.departmentId} value={dept.departmentId}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </td>
          </tr>

          {/* Service Name */}
          <tr>
            <td className="px-6 py-4">Service Name</td>
            <td className="px-6 py-4">
              <input
                type="text"
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                className="px-3 py-2 w-full rounded bg-gray-800 text-white border border-gray-600"
                placeholder="Enter service name"
                required
              />
            </td>
          </tr>

          {/* Instructions */}
          <tr>
            <td className="px-6 py-4">Instructions</td>
            <td className="px-6 py-4">
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="px-3 py-2 w-full rounded bg-gray-800 text-white border border-gray-600"
                placeholder="Enter instructions (optional)"
              />
            </td>
          </tr>

          {/* Prefix */}
          <tr>
            <td className="px-6 py-4">Prefix</td>
            <td className="px-6 py-4">
              <input
                type="text"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                className="px-3 py-2 w-full rounded bg-gray-800 text-white border border-gray-600"
                placeholder="Enter prefix (e.g., A, B)"
                required
              />
            </td>
          </tr>

          {/* Buttons */}
          <tr>
            <td className="px-6 py-4 font-semibold">Actions</td>
            <td className="px-6 py-4 flex gap-3">
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                {loading ? "Adding..." : "Add"}
              </button>
              <button
                type="button"
                onClick={() => router.push("/services/service")}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                Cancel
              </button>
            </td>
          </tr>
        </TableWrapper>
      </form>
    </div>
  );
}
