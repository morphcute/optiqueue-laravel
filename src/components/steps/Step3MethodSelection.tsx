// components/steps/Step3MethodSelection.tsx
import { Zap, AlertCircle } from "lucide-react";
import UniversityLogo from "../ticket-page/UniversityLogo";
import Header from "../ticket-page/Header";
import { Smartphone, Printer, Users } from "lucide-react";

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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 sm:p-6">
      <div className="max-w-2xl mx-auto">
        <Header
          title="How would you like your ticket?"
          subtitle="Choose your preferred method"
          gradientFrom="emerald"
          gradientTo="emerald"
          showBackButton
          onBack={onBack}
          backButtonColor="emerald"
        />

        <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-4 sm:p-8 border border-slate-700">
          <UniversityLogo gradientFrom="emerald" gradientTo="emerald" size="sm" />

          <div className="bg-slate-700/50 rounded-xl p-3 sm:p-4 mb-4 sm:mb-6 border border-slate-600 flex items-start gap-3 sm:gap-4">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
              <Users className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
            </div>
            <div className="text-xs sm:text-sm">
              <p className="text-slate-300">
                You are about to join the{" "}
                <span className="font-semibold text-white">{serviceName}</span>{" "}
                queue in {departmentName}.
              </p>
              <p className="text-slate-400 mt-1">
                Your exact position will be shown on the ticket.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <button
              onClick={() => onSelectMethod("print")}
              disabled={isGenerating}
              className="group relative overflow-hidden rounded-2xl p-6 sm:p-8 bg-gradient-to-br from-blue-600 to-blue-700 text-white hover:shadow-2xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 touch-manipulation"
            >
              <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
              <div className="relative z-10 flex flex-col items-center gap-3 sm:gap-4">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 rounded-xl flex items-center justify-center group-hover:bg-white/30 transition-colors">
                  <Printer className="w-6 h-6 sm:w-8 sm:h-8" />
                </div>
                <div>
                  <h3 className="font-bold text-lg sm:text-xl mb-1 sm:mb-2">
                    Print Ticket
                  </h3>
                  <p className="text-xs sm:text-sm text-blue-100">
                    Get a physical paper ticket
                  </p>
                </div>
                {isGenerating && <Zap className="w-5 h-5 animate-spin" />}
              </div>
            </button>

            <button
              onClick={() => onSelectMethod("mobile")}
              disabled={isGenerating}
              className="group relative overflow-hidden rounded-2xl p-6 sm:p-8 bg-gradient-to-br from-purple-600 to-purple-700 text-white hover:shadow-2xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 touch-manipulation"
            >
              <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
              <div className="relative z-10 flex flex-col items-center gap-3 sm:gap-4">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 rounded-xl flex items-center justify-center group-hover:bg-white/30 transition-colors">
                  <Smartphone className="w-6 h-6 sm:w-8 sm:h-8" />
                </div>
                <div>
                  <h3 className="font-bold text-lg sm:text-xl mb-1 sm:mb-2">
                    Mobile Ticket
                  </h3>
                  <p className="text-xs sm:text-sm text-purple-100">
                    Scan QR to open ticket
                  </p>
                </div>
                {isGenerating && <Zap className="w-5 h-5 animate-spin" />}
              </div>
            </button>
          </div>

          <p className="text-center text-slate-400 text-xs sm:text-sm mt-6 sm:mt-8">
            Mobile ticket is created now and will open after scanning the QR code.
          </p>
        </div>
      </div>
    </div>
  );
}