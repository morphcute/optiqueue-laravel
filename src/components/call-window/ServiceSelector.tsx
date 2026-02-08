// components/call-window/ServiceSelector.tsx
import { Bell } from "lucide-react";

type Service = {
  id: number;
  name: string;
  queueCount: number;
};

type ServiceSelectorProps = {
  services: any[];
  selectedService: string | null;
  onSelectService: (serviceId: string) => void;
};

export function ServiceSelector({
  services,
  selectedService,
  onServiceSelect,
}: {
  services: any[];
  selectedService: string | null;
  onServiceSelect: (serviceId: string) => void;
}) {
  if (services.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-400 uppercase tracking-widest">
          Available Services
        </h2>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Bell className="w-3 h-3" />
          <span className="hidden sm:inline">Auto-refresh enabled</span>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3">
        {services.map((service: any) => (
          <button
            key={service.id}
            onClick={() => onServiceSelect(service.id.toString())}
            className={`group relative overflow-hidden w-full px-4 py-4 rounded-xl font-bold text-sm sm:text-base transition-all duration-300 text-left ${
              selectedService === service.id.toString()
                ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-500/30"
                : "bg-slate-100 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 hover:border-blue-400/70 dark:hover:border-blue-500/50 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-300"
            }`}
          >
            <div className="relative z-10 flex items-center justify-between">
              <span className="truncate">{service.name}</span>
              <span
                className={`flex-shrink-0 min-w-[1.5rem] h-6 flex items-center justify-center px-2 rounded-full text-xs font-black tabular-nums ${
                  selectedService === service.id.toString()
                    ? "bg-white/20 text-white"
                    : "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                }`}
              >
                {service.queueCount}
              </span>
            </div>
            {selectedService === service.id.toString() && (
              <div className="absolute inset-0 bg-gradient-to-r from-blue-400/0 via-blue-400/10 to-blue-400/0 animate-pulse" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}