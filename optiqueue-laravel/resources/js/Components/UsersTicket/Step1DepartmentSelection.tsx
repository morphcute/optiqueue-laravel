import { Zap, AlertCircle } from 'lucide-react';
import { Department } from '@/types';

interface Step1Props {
    departments: Department[];
    loading: boolean;
    onSelectDepartment: (deptId: number, deptName: string) => void;
    branding?: {
        bannerUrl?: string | null;
        logoUrl?: string | null;
        kioskTitle?: string | null;
        kioskWelcomeText?: string | null;
        kioskWelcomeSubtext?: string | null;
        footerText?: string | null;
    };
}

export default function Step1DepartmentSelection({
    departments,
    loading,
    onSelectDepartment,
    branding,
}: Step1Props) {
    const bannerSrc =
        branding?.bannerUrl?.trim() ||
        branding?.logoUrl?.trim() ||
        '/assets/img/enverga-banner.png';
    
    const kioskTitle = branding?.kioskTitle || 'OptiQueue - Optimize Your Flow';
    const welcomeText =
        branding?.kioskWelcomeText ||
        'Welcome to the Manuel S. Enverga University Foundation - Candelaria Inc. Queuing System.';
    const welcomeSubtext =
        branding?.kioskWelcomeSubtext ||
        'We are committed to providing efficient and courteous service.';
    const footerText =
        branding?.footerText ||
        '© 2026 Manuel S. Enverga University Foundation - Candelaria Inc. All Rights Reserved.';

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-200 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-4 sm:p-6 lg:p-8 flex flex-col">
            <div className="flex-1 flex items-center justify-center">
                <div className="w-full max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-red-800 to-red-900 text-white px-6 sm:px-8 lg:px-10 py-5 sm:py-6 lg:py-7 rounded-t-2xl lg:rounded-t-3xl shadow-2xl relative">
                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold">
                            {kioskTitle}
                        </h1>
                        <p className="text-red-100 text-sm sm:text-base mt-1">
                            Select a department to get started
                        </p>
                    </div>

                    <div className="bg-white dark:bg-slate-800 rounded-b-2xl lg:rounded-b-3xl shadow-2xl p-6 sm:p-8 lg:p-12 border border-slate-200 dark:border-slate-700">
                        {/* University Banner */}
                        <div className="flex items-center justify-center mb-8 sm:mb-10 lg:mb-14 pb-8 sm:pb-10 lg:pb-14 border-b border-slate-300 dark:border-slate-700">
                            <img 
                                src={bannerSrc}
                                alt="Manuel S. Enverga University Foundation - Candelaria Inc."
                                className="w-full max-w-3xl h-auto"
                                onError={(e) => {
                                    (e.target as HTMLImageElement).src = '/assets/img/enverga-banner.png';
                                }}
                            />
                        </div>

                        {/* Departments Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8 mb-8 sm:mb-10 lg:mb-12">
                            {loading ? (
                                <div className="col-span-full text-center py-16 sm:py-20">
                                    <div className="inline-block">
                                        <Zap className="w-10 h-10 sm:w-12 sm:h-12 text-red-600 dark:text-red-400 animate-spin mb-4" />
                                        <p className="text-slate-600 dark:text-slate-400 text-base sm:text-lg">Loading departments...</p>
                                    </div>
                                </div>
                            ) : departments.length === 0 ? (
                                <div className="col-span-full text-center py-16 sm:py-20">
                                    <AlertCircle className="w-10 h-10 sm:w-12 sm:h-12 text-red-600 dark:text-red-400 mx-auto mb-4" />
                                    <p className="text-slate-600 dark:text-slate-400 text-base sm:text-lg">No departments available</p>
                                </div>
                            ) : (
                                departments.map((dept) => (
                                    <button
                                        key={dept.id}
                                        onClick={() =>
                                            onSelectDepartment(dept.id, dept.name)
                                        }
                                        className="group relative overflow-hidden bg-gradient-to-br from-red-800 to-red-900 hover:from-red-700 hover:to-red-800 text-white py-10 sm:py-12 lg:py-16 px-6 sm:px-8 rounded-2xl lg:rounded-3xl font-bold text-lg sm:text-xl lg:text-2xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-300 uppercase tracking-wider touch-manipulation"
                                    >
                                        <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
                                        <span className="relative z-10">{dept.name}</span>
                                    </button>
                                ))
                            )}
                        </div>

                        {/* Footer */}
                        <div className="text-center text-slate-500 dark:text-slate-400 text-xs sm:text-sm space-y-2 pt-6 sm:pt-8 border-t border-slate-200 dark:border-slate-700 px-4">
                            <p>{welcomeText}</p>
                            <p>{welcomeSubtext}</p>
                            
                            {/* Developer Credits - Middle & Prominent */}
                            <div className="py-2">
                                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 tracking-wide">
                                    Devs: <span className="text-red-700 dark:text-red-400">Kim Lester Evangelista</span> & <span className="text-red-700 dark:text-red-400">Ronnel Maala</span>
                                </p>
                            </div>

                            <div className="mt-2">
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {footerText}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}