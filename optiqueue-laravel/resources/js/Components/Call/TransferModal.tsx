import axios from 'axios';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    AlertCircle,
    ArrowRight,
    Building2,
    CheckCircle2,
    ClipboardList,
    X,
    Zap,
} from 'lucide-react';

type Department = {
    id: number;
    name: string;
};

type Service = {
    ServiceID: number;
    Name: string;
};

type Theme = 'orange' | 'blue';

type Props = {
    isOpen: boolean;
    onClose: () => void;
    ticketNumber: string;
    departments: Department[];
    onTransfer: (serviceId: number) => Promise<void>;
    theme?: Theme;
    sourceService?: string;
};

export default function TransferModal({
    isOpen,
    onClose,
    ticketNumber,
    departments,
    onTransfer,
    theme = 'orange',
    sourceService,
}: Props) {
    const [transferStep, setTransferStep] = useState<1 | 2>(1);
    const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
    const [departmentServices, setDepartmentServices] = useState<Service[]>([]);
    const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
    const [loadingServices, setLoadingServices] = useState(false);

    const colors = useMemo(() => {
        const themeColors = {
            orange: {
                gradient: 'from-orange-500 to-orange-600',
                border: 'border-orange-600',
                bg: 'from-orange-50 to-orange-100/50 dark:from-orange-900/20 dark:to-orange-800/20',
                borderColor: 'border-orange-200 dark:border-orange-500/30',
                text: 'text-orange-600 dark:text-orange-400',
                hover: 'hover:border-orange-400 dark:hover:border-orange-500',
                hoverBg: 'from-orange-500/0 to-orange-500/10',
                iconBg: 'bg-orange-100 dark:bg-orange-900/30',
                iconHoverBg: 'group-hover:bg-orange-200 dark:group-hover:bg-orange-800/50',
                progressBg: 'from-orange-500 to-orange-600',
                shadow: 'shadow-orange-500/30',
                buttonGradient:
                    'from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-400',
            },
            blue: {
                gradient: 'from-blue-500 to-blue-600',
                border: 'border-blue-600',
                bg: 'from-blue-50 to-blue-100/50 dark:from-blue-900/20 dark:to-blue-800/20',
                borderColor: 'border-blue-200 dark:border-blue-500/30',
                text: 'text-blue-600 dark:text-blue-400',
                hover: 'hover:border-blue-400 dark:hover:border-blue-500',
                hoverBg: 'from-blue-500/0 to-blue-500/10',
                iconBg: 'bg-blue-100 dark:bg-blue-900/30',
                iconHoverBg: 'group-hover:bg-blue-200 dark:group-hover:bg-blue-800/50',
                progressBg: 'from-blue-500 to-blue-600',
                shadow: 'shadow-blue-500/30',
                buttonGradient:
                    'from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400',
            },
        } as const;

        return themeColors[theme];
    }, [theme]);

    const reset = useCallback(() => {
        setTransferStep(1);
        setSelectedDepartmentId(null);
        setDepartmentServices([]);
        setSelectedServiceId(null);
        onClose();
    }, [onClose]);

    useEffect(() => {
        if (!isOpen) {
            setTransferStep(1);
            setSelectedDepartmentId(null);
            setDepartmentServices([]);
            setSelectedServiceId(null);
        }
    }, [isOpen]);

    const handleDepartmentSelect = useCallback(async (deptId: number) => {
        setSelectedDepartmentId(deptId);
        setSelectedServiceId(null);
        setLoadingServices(true);
        try {
            const res = await axios.get('/api/services', {
                params: { departmentId: deptId, activeOnly: true },
                headers: { 'Cache-Control': 'no-store' },
            });
            const services: Service[] = Array.isArray(res.data) ? res.data : [];
            setDepartmentServices(services);
            setTransferStep(2);
        } finally {
            setLoadingServices(false);
        }
    }, []);

    const handleConfirmTransfer = useCallback(async () => {
        if (!selectedServiceId) return;
        await onTransfer(selectedServiceId);
        reset();
    }, [onTransfer, reset, selectedServiceId]);

    const backToDepartments = () => {
        setTransferStep(1);
        setSelectedDepartmentId(null);
        setDepartmentServices([]);
        setSelectedServiceId(null);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
            <button
                className="absolute inset-0 bg-black/70 backdrop-blur-md"
                onClick={reset}
                type="button"
            />

            <div className="relative w-full max-w-2xl rounded-3xl border-2 border-slate-200 bg-gradient-to-br from-white via-slate-50 to-white p-6 shadow-2xl animate-in zoom-in-95 duration-300 dark:border-slate-700 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 sm:p-8">
                <div className="mb-6 flex items-start justify-between">
                    <div className="flex-1">
                        <div className="mb-2 flex items-center gap-3">
                            <div
                                className={`rounded-xl bg-gradient-to-br p-3 shadow-lg ${colors.gradient}`}
                            >
                                <Zap className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">
                                    Transfer Ticket
                                </h2>
                                <p className="text-sm text-slate-600 dark:text-slate-400">
                                    Step {transferStep} of 2
                                </p>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={reset}
                        className="rounded-lg p-2 transition-colors hover:bg-slate-100 dark:hover:bg-slate-700"
                        type="button"
                    >
                        <X className="h-6 w-6 text-slate-500" />
                    </button>
                </div>

                <div
                    className={`mb-6 rounded-2xl border-2 bg-gradient-to-r p-4 ${colors.bg} ${colors.borderColor}`}
                >
                    <div className="flex items-center gap-3">
                        <AlertCircle
                            className={`h-8 w-8 flex-shrink-0 ${colors.text}`}
                        />
                        <div>
                            <p className="mb-1 text-sm font-medium text-slate-700 dark:text-slate-300">
                                Transferring Ticket
                            </p>
                            <p
                                className={`font-mono text-3xl font-black ${colors.text}`}
                            >
                                {ticketNumber}
                            </p>
                            {sourceService ? (
                                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                                    From: {sourceService}
                                </p>
                            ) : null}
                        </div>
                    </div>
                </div>

                <div className="relative mb-8 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                        className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r transition-all duration-500 ${colors.progressBg}`}
                        style={{ width: transferStep === 1 ? '50%' : '100%' }}
                    />
                </div>

                {transferStep === 1 ? (
                    <div className="space-y-4">
                        <div className="mb-4 flex items-center gap-2">
                            <Building2 className={`h-5 w-5 ${colors.text}`} />
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                Select Department
                            </h3>
                        </div>

                        <div className="grid max-h-96 grid-cols-1 gap-3 overflow-y-auto pr-2 sm:grid-cols-2">
                            {departments.map((dept) => (
                                <button
                                    key={dept.id}
                                    onClick={() => handleDepartmentSelect(dept.id)}
                                    className={`group relative overflow-hidden rounded-xl border-2 border-slate-200 bg-gradient-to-br from-slate-50 to-slate-100 p-4 transition-all duration-300 hover:scale-105 hover:shadow-xl dark:border-slate-600 dark:from-slate-800 dark:to-slate-700 ${colors.hover}`}
                                    type="button"
                                >
                                    <div
                                        className={`absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity group-hover:opacity-100 ${colors.hoverBg}`}
                                    />
                                    <div className="relative flex items-center gap-3">
                                        <div
                                            className={`rounded-lg p-2 transition-colors ${colors.iconBg} ${colors.iconHoverBg}`}
                                        >
                                            <Building2
                                                className={`h-5 w-5 ${colors.text}`}
                                            />
                                        </div>
                                        <span className="text-left font-bold text-slate-900 dark:text-white">
                                            {dept.name}
                                        </span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <button
                            onClick={backToDepartments}
                            className={`mb-4 flex items-center gap-2 text-sm text-slate-600 transition-colors dark:text-slate-400 hover:${colors.text}`}
                            type="button"
                        >
                            <ArrowRight className="h-4 w-4 rotate-180" />
                            Back to Departments
                        </button>

                        <div className="mb-4 flex items-center gap-2">
                            <ClipboardList className={`h-5 w-5 ${colors.text}`} />
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                                Select Target Service
                            </h3>
                        </div>

                        {loadingServices ? (
                            <div className="flex flex-col items-center justify-center py-12">
                                <Zap className={`mb-4 h-12 w-12 animate-spin ${colors.text}`} />
                                <p className="text-slate-600 dark:text-slate-400">
                                    Loading services...
                                </p>
                            </div>
                        ) : departmentServices.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12">
                                <AlertCircle className="mb-4 h-12 w-12 text-slate-400" />
                                <p className="text-slate-600 dark:text-slate-400">
                                    No services available
                                </p>
                            </div>
                        ) : (
                            <div className="max-h-96 space-y-3 overflow-y-auto pr-2">
                                {departmentServices.map((service) => (
                                    <button
                                        key={service.ServiceID}
                                        onClick={() => setSelectedServiceId(service.ServiceID)}
                                        className={`w-full rounded-xl border-2 p-4 transition-all duration-300 hover:scale-105 ${
                                            selectedServiceId === service.ServiceID
                                                ? `bg-gradient-to-r text-white shadow-xl ${colors.gradient} ${colors.border} ${colors.shadow}`
                                                : `border-slate-200 bg-slate-50 dark:border-slate-600 dark:bg-slate-800 ${colors.hover}`
                                        }`}
                                        type="button"
                                    >
                                        <div className="flex items-center justify-between">
                                            <span
                                                className={`text-left font-bold ${
                                                    selectedServiceId === service.ServiceID
                                                        ? 'text-white'
                                                        : 'text-slate-900 dark:text-white'
                                                }`}
                                            >
                                                {service.Name}
                                            </span>
                                            {selectedServiceId === service.ServiceID ? (
                                                <CheckCircle2 className="h-6 w-6 text-white" />
                                            ) : null}
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="mt-6 flex gap-3 border-t border-slate-200 pt-6 dark:border-slate-700">
                            <button
                                onClick={reset}
                                className="flex-1 rounded-xl border-2 border-slate-300 px-6 py-3 font-bold text-slate-900 transition-colors hover:bg-slate-100 dark:border-slate-600 dark:text-white dark:hover:bg-slate-700"
                                type="button"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirmTransfer}
                                disabled={!selectedServiceId}
                                className={`flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r px-6 py-3 font-bold text-white shadow-xl transition-all disabled:cursor-not-allowed disabled:opacity-50 ${colors.buttonGradient} ${colors.shadow}`}
                                type="button"
                            >
                                <CheckCircle2 className="h-5 w-5" />
                                Confirm Transfer
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

