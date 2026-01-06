// components/steps/Step1DepartmentSelection.tsx
import { Zap, AlertCircle } from "lucide-react";
import UniversityLogo from "../ticket-page/UniversityLogo";
import Header from "../ticket-page/Header";
import { Department } from "@/types/ticket-page";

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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 sm:p-6">
      <div className="max-w-6xl mx-auto">
        <Header
          title="OptiQueue - Optimize Your Flow"
          subtitle="Select a department to get started"
          gradientFrom="cyan"
          gradientTo="cyan"
        />

        <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-4 sm:p-12 border border-slate-700">
          <UniversityLogo gradientFrom="cyan" gradientTo="cyan" size="md" />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
            {loading ? (
              <div className="col-span-full text-center py-12">
                <div className="inline-block">
                  <Zap className="w-8 h-8 text-cyan-400 animate-spin mb-3" />
                  <p className="text-slate-400">Loading departments...</p>
                </div>
              </div>
            ) : departments.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-3" />
                <p className="text-slate-400">No departments available</p>
              </div>
            ) : (
              departments.map((dept) => (
                <button
                  key={dept.departmentId}
                  onClick={() =>
                    onSelectDepartment(dept.departmentId, dept.name)
                  }
                  className="group relative overflow-hidden bg-gradient-to-br from-cyan-600 to-cyan-700 text-white py-8 sm:py-12 px-4 sm:px-6 rounded-2xl font-bold text-base sm:text-lg hover:shadow-2xl hover:scale-105 transition-all duration-300 uppercase tracking-wider touch-manipulation"
                >
                  <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
                  <span className="relative z-10">{dept.name}</span>
                </button>
              ))
            )}
          </div>

          <div className="text-center text-slate-400 text-xs sm:text-sm space-y-2 pt-6 sm:pt-8 border-t border-slate-700 px-4">
            <p>
              Welcome to the Manuel S. Enverga University Foundation -
              Candelaria Inc. Queuing System.
            </p>
            <p>
              We are committed to providing efficient and courteous service.
            </p>
            <div className="mt-4 pt-4 border-t border-slate-700/50">
              <p className="text-slate-500 text-xs mb-2">Developed by:</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
                <p className="text-cyan-400 font-medium">Kim Lester L. Evangelista</p>
                <span className="hidden sm:inline text-slate-600">•</span>
                <p className="text-cyan-400 font-medium">Ronnel Maala</p>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-3 sm:mt-4">
              © 2026 Manuel S. Enverga University Foundation - Candelaria Inc.
              All Rights Reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}