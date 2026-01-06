// components/steps/Step3MethodSelection.tsx
import { Zap, ChevronRight } from "lucide-react";
import { Smartphone, Printer, Users } from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface Step3Props {
  departmentName: string;
  serviceName: string;
  isGenerating: boolean;
  onSelectMethod: (method: "print" | "mobile") => void;
  onBack: () => void;
}

export default function Step3MethodSelection({
  departmentName,
  serviceName,
  isGenerating,
  onSelectMethod,
  onBack,
}: Step3Props) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 light:from-slate-50 light:via-slate-100 light:to-slate-200 p-4 sm:p-6 lg:p-8 flex items-center justify-center">
      <div className="w-full max-w-5xl mx-auto">
          {/* Header */}
          <div className="bg-gradient-to-r from-red-800 to-red-900 text-white px-6 sm:px-8 lg:px-10 py-4 sm:py-5 lg:py-6 rounded-t-2xl lg:rounded-t-3xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-2xl relative">
            {/* Theme Toggle - Top Right */}
            <div className="absolute top-4 right-4 sm:relative sm:top-0 sm:right-0 sm:order-3">
              <ThemeToggle />
            </div>
            
            <div className="flex-1 pr-12 sm:pr-0">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold">How would you like your ticket?</h1>
              <p className="text-red-100 text-xs sm:text-sm mt-1">Choose your preferred method</p>
            </div>
            
            <button
              onClick={onBack}
              className="bg-white text-red-800 px-6 sm:px-8 py-2.5 sm:py-3 rounded-lg font-bold hover:bg-red-50 transition-colors flex items-center gap-2 touch-manipulation text-base sm:text-lg sm:order-2"
            >
              <ChevronRight className="w-5 h-5 rotate-180" />
              Back
            </button>
          </div>

          <div className="bg-slate-800 dark:bg-slate-900 light:bg-white rounded-b-2xl lg:rounded-b-3xl shadow-2xl p-4 sm:p-6 lg:p-8 border border-slate-700 dark:border-slate-800 light:border-slate-200">
            {/* University Banner */}
            <div className="flex items-center justify-center mb-4 sm:mb-6 lg:mb-8 pb-4 sm:pb-6 lg:pb-8 border-b border-slate-700 dark:border-slate-600 light:border-slate-300">
              <img 
                src="/assets/img/enverga-banner.png" 
                alt="Manuel S. Enverga University Foundation - Candelaria Inc."
                className="w-full max-w-xl h-auto"
              />
            </div>

            <div className="bg-slate-700/50 dark:bg-slate-800/50 light:bg-slate-100 rounded-xl lg:rounded-2xl p-3 sm:p-4 lg:p-5 mb-4 sm:mb-6 lg:mb-8 border border-slate-600 dark:border-slate-700 light:border-slate-300 flex items-start gap-3 sm:gap-4">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-red-500/20 dark:bg-red-500/30 light:bg-red-200 flex items-center justify-center flex-shrink-0">
                <Users className="w-4 h-4 sm:w-5 sm:h-5 text-red-400 dark:text-red-500 light:text-red-600" />
              </div>
              <div className="text-xs sm:text-sm lg:text-base">
                <p className="text-slate-300 dark:text-slate-400 light:text-slate-700">
                  You are about to join the{" "}
                  <span className="font-semibold text-white dark:text-slate-200 light:text-slate-900">{serviceName}</span>{" "}
                  queue in {departmentName}.
                </p>
                <p className="text-slate-400 dark:text-slate-500 light:text-slate-600 mt-2">
                  Your exact position will be shown on the ticket.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 lg:gap-10 mb-8">
              <button
                onClick={() => onSelectMethod("print")}
                disabled={isGenerating}
                className="group relative overflow-hidden rounded-2xl lg:rounded-3xl p-8 sm:p-10 lg:p-12 bg-gradient-to-br from-red-800 to-red-900 hover:from-red-700 hover:to-red-800 text-white hover:shadow-2xl hover:scale-[1.02] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 touch-manipulation"
              >
                <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
                <div className="relative z-10 flex flex-col items-center gap-3 sm:gap-4 lg:gap-5">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 bg-white/20 rounded-xl lg:rounded-2xl flex items-center justify-center group-hover:bg-white/30 transition-colors">
                    <Printer className="w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl sm:text-2xl lg:text-2xl mb-2">
                      Print Ticket
                    </h3>
                    <p className="text-xs sm:text-sm lg:text-base text-red-100">
                      Get a physical paper ticket
                    </p>
                  </div>
                  {isGenerating && <Zap className="w-6 h-6 animate-spin" />}
                </div>
              </button>

              <button
                onClick={() => onSelectMethod("mobile")}
                disabled={isGenerating}
                className="group relative overflow-hidden rounded-2xl lg:rounded-3xl p-8 sm:p-10 lg:p-12 bg-gradient-to-br from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white hover:shadow-2xl hover:scale-[1.02] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 touch-manipulation"
              >
                <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
                <div className="relative z-10 flex flex-col items-center gap-3 sm:gap-4 lg:gap-5">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 bg-white/20 rounded-xl lg:rounded-2xl flex items-center justify-center group-hover:bg-white/30 transition-colors">
                    <Smartphone className="w-7 h-7 sm:w-8 sm:h-8 lg:w-10 lg:h-10" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl sm:text-2xl lg:text-2xl mb-2">
                      Mobile Ticket
                    </h3>
                    <p className="text-xs sm:text-sm lg:text-base text-purple-100">
                      Scan QR to open ticket
                    </p>
                  </div>
                  {isGenerating && <Zap className="w-6 h-6 animate-spin" />}
                </div>
              </button>
            </div>

            <p className="text-center text-slate-400 dark:text-slate-500 light:text-slate-600 text-xs sm:text-sm lg:text-base mb-4">
              Mobile ticket is created now and will open after scanning the QR code.
            </p>

            {/* Footer */}
            <div className="text-center text-slate-400 dark:text-slate-500 light:text-slate-600 text-xs space-y-1 pt-4 border-t border-slate-700 dark:border-slate-600 light:border-slate-300 px-4">
              <div className="mb-2">
                <p className="text-slate-500 text-xs mb-1">Developed by:</p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2">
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