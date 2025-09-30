"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import TableWrapper from "@/components/ui/table-wrapper";

export default function EditDepartmentPage() {
  const { id } = useParams();
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);

  // fetch department
  useEffect(() => {
    async function fetchDepartment() {
      try {
        const res = await fetch(`/api/departments/${id}`);
        if (!res.ok) throw new Error("Failed to fetch department");
        const data = await res.json();
        setName(data.name);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    if (id) fetchDepartment();
  }, [id]);

  async function handleUpdate() {
    try {
      const res = await fetch(`/api/departments/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, status: "Active" }),
      });
      if (res.ok) router.push("/department/departments");
    } catch (err) {
      console.error("Update failed", err);
    }
  }

  async function handleDelete() {
    try {
      const res = await fetch(`/api/departments/${id}`, {
        method: "DELETE",
      });
      if (res.ok) router.push("/department/departments");
    } catch (err) {
      console.error("Delete failed", err);
    }
  }

  if (loading) return <p className="text-gray-400">Loading...</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Edit Department</h1>

      <TableWrapper
        headers={["Name", "Actions"]}
        colSpan={2}
        emptyMessage="No department found"
      >
        <tr>
          <td className="px-6 py-4">
            <input
              type="text"
              className="w-full px-3 py-2 rounded-md bg-gray-800 text-white border border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </td>
          <td className="px-6 py-4 space-x-2">
            <button
              onClick={handleUpdate}
              className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Update
            </button>
            <button
              onClick={handleDelete}
              className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Delete
            </button>
          </td>
        </tr>
      </TableWrapper>
    </div>
  );
}
