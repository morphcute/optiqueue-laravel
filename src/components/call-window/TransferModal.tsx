// components/call-window/TransferModal.tsx
"use client";

import { useState, useCallback } from "react";
import {
  X,
  Building2,
  Zap,
  CheckCircle2,
  AlertCircle,
  ClipboardList,
  ArrowRight,
} from "lucide-react";

type Department = {
  departmentId: number;
  name: string;
};

type Service = {
  ServiceID: number;
  Name: string;
};

interface TransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketNumber: string;
  departments: Department[];
  onTransfer: (serviceId: string) => Promise<void>;
  theme?: "orange" | "blue";
  sourceService?: string;
}

export function TransferModal({
  isOpen,
  onClose,
  ticketNumber,
  departments,
  onTransfer,
  theme = "orange",
  sourceService,
}: TransferModalProps) {
  const [transferStep, setTransferStep] = useState<1 | 2>(1);
  const [selectedDepartment, setSelectedDepartment] = useState<number | null>(null);
  const [departmentServices, setDepartmentServices] = useState<Service[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [loadingServices, setLoadingServices] = useState(false);

  const themeColors = {
    orange: {
      gradient: "from-orange-500 to-orange-600",
      border: "border-orange-600",
      bg: "from-orange-50 to-orange-100/50 dark:from-orange-900/20 dark:to-orange-800/20",
      borderColor: "border-orange-200 dark:border-orange-500/30",
      text: "text-orange-600 dark:text-orange-400",
      hover: "hover:border-orange-400 dark:hover:border-orange-500",
      hoverBg: "from-orange-500/0 to-orange-500/10",
      iconBg: "bg-orange-100 dark:bg-orange-900/30",
      iconHoverBg: "group-hover:bg-orange-200 dark:group-hover:bg-orange-800/50",
      progressBg: "from-orange-500 to-orange-600",
      shadow: "shadow-orange-500/30",
      buttonGradient: "from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-400",
    },
    blue: {
      gradient: "from-blue-500 to-blue-600",
      border: "border-blue-600",
      bg: "from-blue-50 to-blue-100/50 dark:from-blue-900/20 dark:to-blue-800/20",
      borderColor: "border-blue-200 dark:border-blue-500/30",
      text: "text-blue-600 dark:text-blue-400",
      hover: "hover:border-blue-400 dark:hover:border-blue-500",
      hoverBg: "from-blue-500/0 to-blue-500/10",
      iconBg: "bg-blue-100 dark:bg-blue-900/30",
      iconHoverBg: "group-hover:bg-blue-200 dark:group-hover:bg-blue-800/50",
      progressBg: "from-blue-500 to-blue-600",
      shadow: "shadow-blue-500/30",
      buttonGradient: "from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400",
    },
  };

  const colors = themeColors[theme];

  const handleDepartmentSelect = useCallback(async (deptId: number) => {
    setSelectedDepartment(deptId);
    setSelectedServiceId("");
    setLoadingServices(true);

    try {
      const res = await fetch(`/api/services?departmentId=${deptId}`, {
        cache: "no-store",
      });
      const data = await res.json();
      setDepartmentServices(data.services || []);
      setTransferStep(2);
    } catch (err) {
      console.error("Failed to fetch services:", err);
    } finally {
      setLoadingServices(false);
    }
  }, []);

  const handleConfirmTransfer = async () => {
    if (!selectedServiceId) return;
    await onTransfer(selectedServiceId);
    handleReset();
  };

  const handleReset = () => {
    setTransferStep(1);
    setSelectedDepartment(null);
    setDepartmentServices([]);
    setSelectedServiceId("");
    onClose();
  };

  const handleBackToDepartments = () => {
    setTransferStep(1);
    setSelectedDepartment(null);
    setDepartmentServices([]);
    setSelectedServiceId("");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
      <div className="bg-gradient-to-br from-white via-slate-50 to-white dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl animate-in zoom-in-95 duration-300">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <div className={`p-3 bg-gradient-to-br ${colors.gradient} rounded-xl shadow-lg`}>
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                  Transfer Ticket
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Step {transferStep} of 2
                </p>
              </div>
            </div>
          </div>
          <button
            onClick={handleReset}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-slate-500" />
          </button>
        </div>

        {/* Ticket Info */}
        <div className={`bg-gradient-to-r ${colors.bg} border-2 ${colors.borderColor} rounded-2xl p-4 mb-6`}>
          <div className="flex items-center gap-3">
            <AlertCircle className={`w-8 h-8 ${colors.text} flex-shrink-0`} />
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Transferring Ticket
              </p>
              <p className={`text-3xl font-black ${colors.text} font-mono`}>
                {ticketNumber}
              </p>
              {sourceService && (
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  From: {sourceService}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="relative h-2 bg-slate-200 dark:bg-slate-700 rounded-full mb-8 overflow-hidden">
          <div
            className={`absolute inset-y-0 left-0 bg-gradient-to-r ${colors.progressBg} rounded-full transition-all duration-500`}
            style={{ width: transferStep === 1 ? "50%" : "100%" }}
          />
        </div>

        {/* Step 1: Department Selection */}
        {transferStep === 1 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-4">
              <Building2 className={`w-5 h-5 ${colors.text}`} />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Select Department
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-2">
              {departments.map((dept) => (
                <button
                  key={dept.departmentId}
                  onClick={() => handleDepartmentSelect(dept.departmentId)}
                  className={`group relative overflow-hidden p-4 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-700 border-2 border-slate-200 dark:border-slate-600 ${colors.hover} rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-xl`}
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${colors.hoverBg} opacity-0 group-hover:opacity-100 transition-opacity`} />
                  <div className="relative flex items-center gap-3">
                    <div className={`p-2 ${colors.iconBg} rounded-lg ${colors.iconHoverBg} transition-colors`}>
                      <Building2 className={`w-5 h-5 ${colors.text}`} />
                    </div>
                    <span className="font-bold text-slate-900 dark:text-white text-left">
                      {dept.name}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Service Selection */}
        {transferStep === 2 && (
          <div className="space-y-4">
            <button
              onClick={handleBackToDepartments}
              className={`flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400 hover:${colors.text} transition-colors mb-4`}
            >
              <ArrowRight className="w-4 h-4 rotate-180" />
              Back to Departments
            </button>

            <div className="flex items-center gap-2 mb-4">
              <ClipboardList className={`w-5 h-5 ${colors.text}`} />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Select Target Service
              </h3>
            </div>

            {loadingServices ? (
              <div className="flex flex-col items-center justify-center py-12">
                <Zap className={`w-12 h-12 ${colors.text} animate-spin mb-4`} />
                <p className="text-slate-600 dark:text-slate-400">Loading services...</p>
              </div>
            ) : departmentServices.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12">
                <AlertCircle className="w-12 h-12 text-slate-400 mb-4" />
                <p className="text-slate-600 dark:text-slate-400">No services available</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                {departmentServices.map((service) => (
                  <button
                    key={service.ServiceID}
                    onClick={() => setSelectedServiceId(String(service.ServiceID))}
                    className={`w-full p-4 rounded-xl border-2 transition-all duration-300 hover:scale-105 ${
                      selectedServiceId === String(service.ServiceID)
                        ? `bg-gradient-to-r ${colors.gradient} ${colors.border} text-white shadow-xl ${colors.shadow}`
                        : `bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-600 ${colors.hover}`
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-bold text-left ${
                        selectedServiceId === String(service.ServiceID)
                          ? "text-white"
                          : "text-slate-900 dark:text-white"
                      }`}>
                        {service.Name}
                      </span>
                      {selectedServiceId === String(service.ServiceID) && (
                        <CheckCircle2 className="w-6 h-6 text-white" />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-3 pt-6 border-t border-slate-200 dark:border-slate-700 mt-6">
              <button
                onClick={handleReset}
                className="flex-1 px-6 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors font-bold text-slate-900 dark:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmTransfer}
                disabled={!selectedServiceId}
                className={`flex-1 px-6 py-3 bg-gradient-to-r ${colors.buttonGradient} text-white rounded-xl transition-all font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xl ${colors.shadow}`}
              >
                <CheckCircle2 className="w-5 h-5" />
                Confirm Transfer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}