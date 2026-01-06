// components/steps/Step2ServiceSelection.tsx
import { Zap, AlertCircle, ChevronRight } from "lucide-react";
import UniversityLogo from "../ticket-page/UniversityLogo";
import Header from "../ticket-page/Header";
import { Service } from "@/types/ticket-page";

interface Step2Props {
  services: Service[];
  loading: boolean;
  departmentName: string;
  onSelectService: (serviceId: number, serviceName: string) => void;
  onBack: () => void;
}

export default function Step2ServiceSelection({
  services,
  loading,
  departmentName,
  onSelectService,
  onBack,
}: Step2Props) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 sm:p-6">
      <div className="max-w-4xl mx-auto">
        <Header
          title="Select a Service"
          subtitle="Choose from available services"
          gradientFrom="amber"
          gradientTo="amber"
          showBackButton
          onBack={onBack}
          backButtonColor="amber"
        />

        <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-4 sm:p-8 border border-slate-700">
          <UniversityLogo gradientFrom="amber" gradientTo="amber" size="sm" />

          <div className="mb-6 sm:mb-8">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Department
            </p>
            <p className="text-2xl sm:text-3xl font-bold text-white">
              {departmentName}
            </p>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="text-center py-12">
                <div className="inline-block">
                  <Zap className="w-8 h-8 text-amber-400 animate-spin mb-3" />
                  <p className="text-slate-400">Loading services...</p>
                </div>
              </div>
            ) : services.length === 0 ? (
              <div className="text-center py-12">
                <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-3" />
                <p className="text-slate-400">
                  No services available for this department
                </p>
              </div>
            ) : (
              services.map((service) => (
                <button
                  key={service.ServiceID}
                  onClick={() => onSelectService(service.ServiceID, service.Name)}
                  className="w-full group relative overflow-hidden bg-gradient-to-r from-amber-600 to-amber-700 text-white py-4 sm:py-5 px-4 sm:px-8 rounded-xl font-bold text-base sm:text-lg hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-between touch-manipulation"
                >
                  <span className="text-left">{service.Name}</span>
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform flex-shrink-0" />
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}