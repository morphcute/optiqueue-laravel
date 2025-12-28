"use client";

import TableWrapper from "@/components/ui/table-wrapper";
import { useRouter } from "next/navigation";

export default function CounterTable({ counters }: { counters: any[] }) {
  const router = useRouter();

  return (
    <TableWrapper
      headers={[
       // "ID",//
        "Counter Name",
        "Assigned Service 1",
        "Assigned Service 2",
        "Assigned Service 3",
        "Assigned Service 4",
        "Assigned User",
        "Status",
        "Actions",
      ]}
      colSpan={9}
      emptyMessage="No counters available"
    >
      {counters?.map((counter: any) => (
        <tr key={counter.CountersID} className="border-b border-gray-700">
          {/* <td className="px-6 py-4">{counter.CountersID}</td> */}
          <td className="px-6 py-4">{counter.counterName}</td>

          {/* ✅ Show service names from JOIN */}
          <td className="px-6 py-4">{counter.serviceName || "N/A"}</td>
          <td className="px-6 py-4">{counter.serviceName1 || "N/A"}</td>
          <td className="px-6 py-4">{counter.serviceName2 || "N/A"}</td>
          <td className="px-6 py-4">{counter.serviceName3 || "N/A"}</td>

          {/* ✅ Assigned User */}
          <td className="px-6 py-4">{counter.assignedUserName || "N/A"}</td>

          <td className="px-6 py-4">
            <span
              className={`px-3 py-1 rounded text-sm ${
                counter.status === "Active"
                  ? "bg-green-600 text-white"
                  : "bg-red-600 text-white"
              }`}
            >
              {counter.status}
            </span>
          </td>

          <td className="px-6 py-4">
            <button
              onClick={() => router.push(`/counter/edit/${counter.CountersID}`)}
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
