"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import TableWrapper from "@/components/ui/table-wrapper";

export default function AddDepartmentPage() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return alert("Please enter a department name");

    setLoading(true);
    try {
      const res = await fetch("/api/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });

      if (res.ok) {
        alert("Department Added");
        router.push("/department/departments");
      } else {
        const err = await res.json();
        alert(err.error || "Failed to add department");
      }
    } catch (err) {
      alert("Error adding department");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Add Department</h1>

      {/* Reuse TableWrapper for consistent design */}
      <TableWrapper
        headers={["Name", "Actions"]}
        colSpan={2}
        emptyMessage=""
      >
        <tr>
          <td className="px-6 py-4">
            <input
              type="text"
              placeholder="Enter department name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-2 w-full rounded bg-gray-800 text-white border border-gray-600"
            />
          </td>
          <td className="px-6 py-4 flex gap-3">
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              {loading ? "Adding..." : "Add"}
            </button>
            <button
              onClick={() => router.push("/department/departments")}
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
