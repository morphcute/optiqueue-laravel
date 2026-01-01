"use client";

import { useRouter } from "next/navigation";

export default function UserTable({ users }: { users: any[] }) {
  const router = useRouter();

  if (users?.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-lg">No users available</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-700 bg-gray-900">
            <th className="px-6 py-4 text-left text-sm font-semibold">Name</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Email</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Role</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Assigned Counter</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr
              key={user.UserID}
              className="border-b border-gray-700 hover:bg-gray-800/50 transition-colors"
            >
              <td className="px-6 py-4 font-medium">{user.Name}</td>

              <td className="px-6 py-4 text-sm text-gray-300">{user.Email}</td>

              <td className="px-6 py-4">
                <span className="px-2 py-1 bg-purple-900/50 text-purple-200 rounded text-xs">
                  {user.Role}
                </span>
              </td>

              <td className="px-6 py-4 text-sm">
                {user.AssignedCounterName ? (
                  <span className="px-2 py-1 bg-blue-900/50 text-blue-200 rounded text-xs">
                    {user.AssignedCounterName}
                  </span>
                ) : (
                  <span className="text-gray-500">—</span>
                )}
              </td>

              <td className="px-6 py-4">
                <span
                  className={`px-3 py-1 rounded text-sm font-medium ${
                    user.status === "Active"
                      ? "bg-green-600/20 text-green-400 border border-green-600/50"
                      : "bg-red-600/20 text-red-400 border border-red-600/50"
                  }`}
                >
                  {user.status}
                </span>
              </td>

              <td className="px-6 py-4">
                <button
                  onClick={() => router.push(`/users/edit/${user.UserID}`)}
                  className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-black rounded font-medium transition-colors"
                >
                  Edit
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}