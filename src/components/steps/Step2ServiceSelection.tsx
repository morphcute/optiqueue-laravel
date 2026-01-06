// components/steps/Step2ServiceSelection.tsx
import { Zap, AlertCircle, ChevronRight } from "lucide-react";
import { Service } from "@/types/ticket-page";
import { ThemeToggle } from "@/components/ui/theme-toggle";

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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 light:from-slate-50 light:via-slate-100 light:to-slate-200 p-4 sm:p-6 lg:p-8 flex items-center justify-center">
      <div className="w-full max-w-5xl mx-auto">
          {/* Header */}
          <div className="bg-gradient-to-r from-red-800 to-red-900 text-white px-6 sm:px-8 lg:px-10 py-5 sm:py-6 lg:py-7 rounded-t-2xl lg:rounded-t-3xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-2xl relative">
            {/* Theme Toggle - Top Right */}
            <div className="absolute top-4 right-4 sm:relative sm:top-0 sm:right-0 sm:order-3">
              <ThemeToggle />
            </div>
            
            <div className="flex-1 pr-12 sm:pr-0">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold">Select a Service</h1>
              <p className="text-red-100 text-sm sm:text-base mt-1">Choose from available services</p>
            </div>
            
            <button
              onClick={onBack}
              className="bg-white text-red-800 px-6 sm:px-8 py-2.5 sm:py-3 rounded-lg font-bold hover:bg-red-50 transition-colors flex items-center gap-2 touch-manipulation text-base sm:text-lg sm:order-2"
            >
              <ChevronRight className="w-5 h-5 rotate-180" />
              Back
            </button>
          </div>

          <div className="bg-slate-800 dark:bg-slate-900 light:bg-white rounded-b-2xl lg:rounded-b-3xl shadow-2xl p-6 sm:p-8 lg:p-12 border border-slate-700 dark:border-slate-800 light:border-slate-200">
            {/* University Banner */}
            <div className="flex items-center justify-center mb-8 sm:mb-10 lg:mb-12 pb-8 sm:pb-10 lg:pb-12 border-b border-slate-700 dark:border-slate-600 light:border-slate-300">
              <img 
                src="/assets/img/enverga-banner.png" 
                alt="Manuel S. Enverga University Foundation - Candelaria Inc."
                className="w-full max-w-2xl h-auto"
              />
            </div>

            <div className="mb-8 sm:mb-10 lg:mb-12">
              <p className="text-xs sm:text-sm font-semibold text-slate-400 dark:text-slate-500 light:text-slate-600 uppercase tracking-wider mb-3">
                Department
              </p>
              <p className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white dark:text-slate-100 light:text-slate-900">
                {departmentName}
              </p>
            </div>

            <div className="space-y-4 sm:space-y-5">
              {loading ? (
                <div className="text-center py-16 sm:py-20">
                  <div className="inline-block">
                    <Zap className="w-10 h-10 sm:w-12 sm:h-12 text-red-400 animate-spin mb-4" />
                    <p className="text-slate-400 dark:text-slate-500 light:text-slate-600 text-base sm:text-lg">Loading services...</p>
                  </div>
                </div>
              ) : services.length === 0 ? (
                <div className="text-center py-16 sm:py-20">
                  <AlertCircle className="w-10 h-10 sm:w-12 sm:h-12 text-red-400 mx-auto mb-4" />
                  <p className="text-slate-400 dark:text-slate-500 light:text-slate-600 text-base sm:text-lg">
                    No services available for this department
                  </p>
                </div>
              ) : (
                services.map((service) => (
                  <button
                    key={service.ServiceID}
                    onClick={() => onSelectService(service.ServiceID, service.Name)}
                    className="w-full group relative overflow-hidden bg-gradient-to-r from-red-800 to-red-900 hover:from-red-700 hover:to-red-800 text-white py-6 sm:py-7 lg:py-8 px-6 sm:px-8 lg:px-10 rounded-xl lg:rounded-2xl font-bold text-lg sm:text-xl lg:text-2xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-200 flex items-center justify-between touch-manipulation"
                  >
                    <span className="text-left">{service.Name}</span>
                    <ChevronRight className="w-6 h-6 sm:w-7 sm:h-7 group-hover:translate-x-1 transition-transform flex-shrink-0" />
                  </button>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="text-center text-slate-400 dark:text-slate-500 light:text-slate-600 text-xs sm:text-sm space-y-2 pt-8 mt-8 border-t border-slate-700 dark:border-slate-600 light:border-slate-300 px-4">
              <div className="mb-3">
                <p className="text-slate-500 text-xs mb-2">Developed by:</p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
                  <p className="text-red-400 dark:text-red-500 light:text-red-600 font-medium">Kim Lester Lubi Evangelista</p>
                  <span className="hidden sm:inline">•</span>
                  <p className="text-red-400 dark:text-red-500 light:text-red-600 font-medium">Ronnel Maala</p>
                </div>
              </div>
              <p className="text-xs">
                © 2026 Manuel S. Enverga University Foundation - Candelaria Inc. All Rights Reserved.
              </p>
            </div>
          </div>
        </div>
      </div>
  );
}