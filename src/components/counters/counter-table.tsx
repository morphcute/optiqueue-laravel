"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CounterTableRedesign({ counters }: { counters: any[] }) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const router = useRouter();

  const getServices = (counter: any) => {
    return [counter.serviceName, counter.serviceName1, counter.serviceName2, counter.serviceName3]
      .filter(Boolean)
      .filter((s) => s !== "N/A");
  };

  if (counters?.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-lg">No counters available</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-700 bg-gray-900">
            <th className="px-6 py-4 text-left text-sm font-semibold">Counter Name</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Services</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Assigned User</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {counters.flatMap((counter: any) => {
            const services = getServices(counter);
            const isExpanded = expandedId === counter.CountersID;

            return [
              <tr key={counter.CountersID} className="border-b border-gray-700 hover:bg-gray-800/50 transition-colors">
                <td className="px-6 py-4 font-medium">{counter.counterName}</td>

                {/* Services with expand button */}
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="flex flex-wrap gap-1">
                      {services.slice(0, 1).map((service, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-blue-900/50 text-blue-200 rounded text-xs"
                        >
                          {service}
                        </span>
                      ))}
                      {services.length > 1 && (
                        <span className="text-xs text-gray-400 ml-1">
                          +{services.length - 1}
                        </span>
                      )}
                    </div>
                    {services.length > 1 && (
                      <button
                        onClick={() =>
                          setExpandedId(isExpanded ? null : counter.CountersID)
                        }
                        className="ml-2 p-1 hover:bg-gray-700 rounded transition-colors"
                        title="Show all services"
                      >
                        <ChevronDown
                          size={16}
                          className={`transition-transform ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    )}
                  </div>
                </td>

                <td className="px-6 py-4">{counter.assignedUserName || "N/A"}</td>

                <td className="px-6 py-4">
                  <span
                    className={`px-3 py-1 rounded text-sm font-medium ${
                      counter.status === "Active"
                        ? "bg-green-600/20 text-green-400 border border-green-600/50"
                        : "bg-red-600/20 text-red-400 border border-red-600/50"
                    }`}
                  >
                    {counter.status}
                  </span>
                </td>

                <td className="px-6 py-4">
                  <button
                    onClick={() => router.push(`/counter/edit/${counter.CountersID}`)}
                    className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-black rounded font-medium transition-colors"
                  >
                    Edit
                  </button>
                </td>
              </tr>,
              ...(isExpanded && services.length > 1
                ? [
                    <tr key={`expanded-${counter.CountersID}`} className="bg-gray-800/30 border-b border-gray-700">
                      <td colSpan={5} className="px-6 py-4">
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-gray-300 mb-3">
                            All Services ({services.length})
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {services.map((service, idx) => (
                              <span
                                key={idx}
                                className="px-3 py-2 bg-blue-900/50 text-blue-200 rounded text-sm border border-blue-800/50"
                              >
                                {service}
                              </span>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>,
                  ]
                : []),
            ];
          })}
        </tbody>
      </table>
    </div>
  );
}