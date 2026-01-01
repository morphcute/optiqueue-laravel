"use client";

import TableWrapper from "@/components/ui/table-wrapper";
import { useRouter } from "next/navigation";

export default function UserTable({ users }: { users: any[] }) {
  const router = useRouter();

  return (
    <TableWrapper
      headers={[
        "Name",
        "Email",
        "Role",
        "Assigned Counter",
        "Status",
        "Actions",
      ]}
      colSpan={6}
      emptyMessage="No users found"
    >
      {users.map((user) => (
        <tr key={user.UserID} className="border-b border-gray-700">
          <td className="px-6 py-4">{user.Name}</td>
          <td className="px-6 py-4">{user.Email}</td>
          <td className="px-6 py-4">{user.Role}</td>
          <td className="px-6 py-4">
            {/* ✅ FIXED: Changed from user.counterName to user.AssignedCounterName */}
            {user.AssignedCounterName || "—"}
          </td>
          <td className="px-6 py-4">
            <span
              className={`px-3 py-1 rounded text-sm ${
                user.status === "Active"
                  ? "bg-green-600 text-white"
                  : "bg-red-600 text-white"
              }`}
            >
              {user.status}
            </span>
          </td>
          <td className="px-6 py-4">
            <button
              onClick={() => router.push(`/users/edit/${user.UserID}`)}
              className="px-4 py-2 bg-yellow-500 text-black rounded hover:bg-yellow-600"
            >
              Edit
            </button>
          </td>
        </tr>
      ))}
    </TableWrapper>
  );
}