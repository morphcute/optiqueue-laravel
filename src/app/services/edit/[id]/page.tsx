"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import TableWrapper from "@/components/ui/table-wrapper";

export default function EditServicePage() {
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  const [service, setService] = useState<any>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // ✅ Fetch service and departments
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [serviceRes, deptRes] = await Promise.all([
          fetch(`/api/services/${id}`),
          fetch(`/api/departments`),
        ]);

        if (serviceRes.ok) {
          const data = await serviceRes.json();
          setService(data.service);
        }

        if (deptRes.ok) {
          const data = await deptRes.json();
          setDepartments(data.departments.filter((d: any) => d.status === "Active"));
        }
      } catch (err) {
        console.error("Failed to fetch data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  // ✅ Save update
  const handleSave = async () => {
    try {
      const res = await fetch(`/api/services/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departmentId: service.departmentId,
          serviceName: service.serviceName,
          instructions: service.instructions,
          prefix: service.prefix,
        }),
      });

      if (res.ok) {
        alert("Service updated successfully");
        router.push("/services/service");
      } else {
        alert("Failed to update service");
      }
    } catch (err) {
      console.error(err);
      alert("Error updating service");
    }
  };

  // ✅ Delete service
  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this service?")) return;

    try {
      const res = await fetch(`/api/services/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        alert("Service deleted");
        router.push("/services/service");
      } else {
        alert("Failed to delete service");
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting service");
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Edit Service</h1>

      <TableWrapper headers={["Field", "Value"]} colSpan={2} emptyMessage="">
        {/* ✅ Department Dropdown */}
        <tr>
          <td className="px-6 py-4 font-semibold">Department</td>
          <td className="px-6 py-4">
            <select
              value={service?.departmentId || ""}
              onChange={(e) =>
                setService({ ...service, departmentId: Number(e.target.value) })
              }
              className="px-3 py-2 w-full rounded bg-gray-800 text-white border border-gray-600"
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

        {/* ✅ Service Name */}
        <tr>
          <td className="px-6 py-4 font-semibold">Service Name</td>
          <td className="px-6 py-4">
            <input
              type="text"
              value={service?.serviceName || ""}
              onChange={(e) =>
                setService({ ...service, serviceName: e.target.value })
              }
              className="px-3 py-2 w-full rounded bg-gray-800 text-white border border-gray-600"
            />
          </td>
        </tr>

        {/* ✅ Instructions */}
        <tr>
          <td className="px-6 py-4 font-semibold">Instructions</td>
          <td className="px-6 py-4">
            <input
              type="text"
              value={service?.instructions || ""}
              onChange={(e) =>
                setService({ ...service, instructions: e.target.value })
              }
              className="px-3 py-2 w-full rounded bg-gray-800 text-white border border-gray-600"
            />
          </td>
        </tr>

        {/* ✅ Prefix */}
        <tr>
          <td className="px-6 py-4 font-semibold">Prefix</td>
          <td className="px-6 py-4">
            <input
              type="text"
              value={service?.prefix || ""}
              onChange={(e) =>
                setService({ ...service, prefix: e.target.value })
              }
              className="px-3 py-2 w-full rounded bg-gray-800 text-white border border-gray-600"
            />
          </td>
        </tr>

        {/* ✅ Action buttons */}
        <tr>
          <td className="px-6 py-4"></td>
          <td className="px-6 py-4 flex gap-3">
            <button
              onClick={handleSave}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Save
            </button>
            <button
              onClick={handleDelete}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Delete
            </button>
            <button
              onClick={() => router.push("/services/service")}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              Cancel
            </button>
          </td>
        </tr>
      </TableWrapper>
    </div>
  );
}
