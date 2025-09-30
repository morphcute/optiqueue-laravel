"use client";

import TableWrapper from "@/components/ui/table-wrapper";
import { useRouter } from "next/navigation";

export default function ServiceTable({ services }: { services: any[] }) {
  const router = useRouter();

  return (
    <TableWrapper
      headers={[
        "ID",
        "Department",
        "Service Name",
        "Instructions",
        "Prefix",
        "Default Number",
        "Status",
        "Date Created",
        "Actions", // 👈 Add actions column
      ]}
      colSpan={9}
      emptyMessage="No services found"
    >
      {services.map((service) => (
        <tr key={service.serviceId} className="border-b border-gray-700">
          <td className="px-6 py-4">{service.serviceId}</td>
          <td className="px-6 py-4">{service.departmentName}</td>
          <td className="px-6 py-4">{service.serviceName}</td>
          <td className="px-6 py-4">
            {service.instructions || <span className="text-gray-400">N/A</span>}
          </td>
          <td className="px-6 py-4">{service.prefix || "—"}</td>
          <td className="px-6 py-4">{service.defaultNumber}</td>
          <td className="px-6 py-4">
            <span
              className={`px-3 py-1 rounded text-sm ${
                service.status === "Active"
                  ? "bg-green-600 text-white"
                  : "bg-red-600 text-white"
              }`}
            >
              {service.status}
            </span>
          </td>
          <td className="px-6 py-4">
            {service.datecreated
              ? new Date(service.datecreated).toLocaleString()
              : "—"}
          </td>
          {/* 👇 Actions column with Edit button */}
          <td className="px-6 py-4">
            <button
              onClick={() => router.push(`/services/edit/${service.serviceId}`)}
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
