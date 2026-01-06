// components/steps/Step1DepartmentSelection.tsx
import { Zap, AlertCircle } from "lucide-react";
import { Department } from "@/types/ticket-page";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface Step1Props {
  departments: Department[];
  loading: boolean;
  onSelectDepartment: (deptId: number, deptName: string) => void;
}

export default function Step1DepartmentSelection({
  departments,
  loading,
  onSelectDepartment,
}: Step1Props) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-200 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-2 md:p-3 lg:p-6 flex items-center justify-center overflow-y-auto">
      <div className="w-full max-w-4xl lg:max-w-5xl xl:max-w-6xl mx-auto py-2">
        {/* Header */}
        <div className="bg-gradient-to-r from-red-800 to-red-900 text-white px-4 md:px-5 lg:px-8 py-2.5 md:py-3 lg:py-5 rounded-t-xl lg:rounded-t-2xl shadow-2xl relative">
          {/* Theme Toggle - Top Right - Fixed Position */}
          <div className="absolute top-3 right-3 md:top-4 md:right-4 z-10">
            <ThemeToggle />
          </div>
          
          <div className="pr-14">
            <h1 className="text-base md:text-lg lg:text-2xl xl:text-3xl font-bold">
              OptiQueue - Optimize Your Flow
            </h1>
            <p className="text-red-100 text-[10px] md:text-xs lg:text-sm mt-0.5">
              Select a department to get started
            </p>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white dark:bg-slate-800 rounded-b-xl lg:rounded-b-2xl shadow-2xl p-3 md:p-4 lg:p-8 border border-slate-200 dark:border-slate-700">
          {/* University Banner */}
          <div className="flex items-center justify-center mb-3 md:mb-4 lg:mb-8 pb-3 md:pb-4 lg:pb-8 border-b border-slate-300 dark:border-slate-700">
            <img 
              src="/assets/img/enverga-banner.png" 
              alt="Manuel S. Enverga University Foundation - Candelaria Inc."
              className="w-full max-w-[320px] md:max-w-lg lg:max-w-2xl h-auto"
            />
          </div>

          {/* Departments Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 lg:gap-5 mb-4 md:mb-5 lg:mb-8">
            {loading ? (
              <div className="col-span-full text-center py-12 md:py-16">
                <div className="inline-block">
                  <Zap className="w-8 h-8 md:w-10 md:h-10 text-red-400 animate-spin mb-3" />
                  <p className="text-slate-600 dark:text-slate-400 text-sm md:text-base">Loading departments...</p>
                </div>
              </div>
            ) : departments.length === 0 ? (
              <div className="col-span-full text-center py-12 md:py-16">
                <AlertCircle className="w-8 h-8 md:w-10 md:h-10 text-red-400 mx-auto mb-3" />
                <p className="text-slate-600 dark:text-slate-400 text-sm md:text-base">No departments available</p>
              </div>
            ) : (
              departments.map((dept) => (
                <button
                  key={dept.departmentId}
                  onClick={() =>
                    onSelectDepartment(dept.departmentId, dept.name)
                  }
                  className="group relative overflow-hidden bg-gradient-to-br from-red-800 to-red-900 hover:from-red-700 hover:to-red-800 text-white py-6 md:py-8 lg:py-12 px-4 md:px-5 lg:px-6 rounded-lg lg:rounded-2xl font-bold text-sm md:text-base lg:text-xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-300 uppercase tracking-wider touch-manipulation min-h-[80px] md:min-h-[100px] lg:min-h-[120px]"
                >
                  <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
                  <span className="relative z-10">{dept.name}</span>
                </button>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="text-center text-slate-600 dark:text-slate-400 text-[10px] md:text-xs space-y-1 pt-3 md:pt-4 lg:pt-6 border-t border-slate-300 dark:border-slate-700 px-2">
            <p className="mb-1">
              Welcome to the Manuel S. Enverga University Foundation -
              Candelaria Inc. Queuing System.
            </p>
            <p className="mb-2">
              We are committed to providing efficient and courteous service.
            </p>
            <div className="mt-2 pt-2 border-t border-slate-300/50 dark:border-slate-700/50">
              <p className="text-slate-500 dark:text-slate-500 text-[9px] md:text-[10px] mb-1">Developed by:</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1">
                <p className="text-red-600 dark:text-red-400 font-medium text-[10px] md:text-xs">Kim Lester Lubi Evangelista</p>
                <span className="hidden sm:inline text-[10px] text-slate-400">•</span>
                <p className="text-red-600 dark:text-red-400 font-medium text-[10px] md:text-xs">Ronnel Maala</p>
              </div>
            </div>
            <p className="text-[9px] md:text-[10px] text-slate-500 dark:text-slate-500 mt-2">
              © 2026 Manuel S. Enverga University Foundation - Candelaria Inc.
              All Rights Reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
