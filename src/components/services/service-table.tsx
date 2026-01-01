"use client";

import { useRouter } from "next/navigation";

export default function ServiceTable({ services }: { services: any[] }) {
  const router = useRouter();

  if (services?.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-lg">No services available</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-700 bg-gray-900">
            <th className="px-6 py-4 text-left text-sm font-semibold">Service Name</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Department</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Prefix</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Default #</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Created</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {services.map((service) => (
            <tr
              key={service.ServiceID}
              className="border-b border-gray-700 hover:bg-gray-800/50 transition-colors"
            >
              <td className="px-6 py-4 font-medium">{service.Name}</td>

              <td className="px-6 py-4">
                <span className="px-2 py-1 bg-indigo-900/50 text-indigo-200 rounded text-xs">
                  {service.departmentName}
                </span>
              </td>

              <td className="px-6 py-4">
                <code className="px-2 py-1 bg-gray-800 text-gray-300 rounded text-xs font-mono">
                  {service.Prefix || "—"}
                </code>
              </td>

              <td className="px-6 py-4 text-sm text-gray-300">
                {service.DefaultNumber || "—"}
              </td>

              <td className="px-6 py-4">
                <span
                  className={`px-3 py-1 rounded text-sm font-medium ${
                    service.status === "Active"
                      ? "bg-green-600/20 text-green-400 border border-green-600/50"
                      : "bg-red-600/20 text-red-400 border border-red-600/50"
                  }`}
                >
                  {service.status}
                </span>
              </td>

              <td className="px-6 py-4 text-sm text-gray-400">
                {service.datecreated
                  ? new Date(service.datecreated).toLocaleDateString()
                  : "—"}
              </td>

              <td className="px-6 py-4">
                <button
                  onClick={() => router.push(`/services/edit/${service.ServiceID}`)}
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