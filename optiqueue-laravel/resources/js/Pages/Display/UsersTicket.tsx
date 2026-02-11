import { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Head } from '@inertiajs/react';
import { toast } from 'react-hot-toast';
import Step1DepartmentSelection from '@/Components/UsersTicket/Step1DepartmentSelection';
import Step2ServiceSelection from '@/Components/UsersTicket/Step2ServiceSelection';
import Step3MethodSelection from '@/Components/UsersTicket/Step3MethodSelection';
import Step4PrintTicket from '@/Components/UsersTicket/Step4PrintTicket';
import Step5MobileTicket from '@/Components/UsersTicket/Step5MobileTicket';
import { Department, Service, TicketData, LoginSettings } from '@/types';

type GenerateTicketResponse =
    | {
          status: 'success';
          ticketNumber: string;
          waiting: number;
          token: string;
          queueId: number;
          serviceName: string;
          departmentName: string;
      }
    | { status: 'error'; message: string };

export default function UsersTicket() {
    const [step, setStep] = useState(1);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [services, setServices] = useState<Service[]>([]);
    const [selectedDepartment, setSelectedDepartment] = useState<number | null>(null);
    const [selectedDepartmentName, setSelectedDepartmentName] = useState('');
    const [selectedService, setSelectedService] = useState<number | null>(null);
    const [selectedServiceName, setSelectedServiceName] = useState('');
    const [ticketData, setTicketData] = useState<TicketData | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [loadingDepartments, setLoadingDepartments] = useState(true);
    const [loadingServices, setLoadingServices] = useState(false);
    const [qrScanned, setQrScanned] = useState(false);
    const [tempToken, setTempToken] = useState<string>('');
    const [currentTime, setCurrentTime] = useState<string>('');
    const [currentDateTime, setCurrentDateTime] = useState<string>('');
    const [isMounted, setIsMounted] = useState(false);
    const [branding, setBranding] = useState<LoginSettings | null>(null);

    // Set mounted flag and update time
    useEffect(() => {
        setIsMounted(true);
        const updateTime = () => {
            const now = new Date();
            setCurrentTime(now.toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit',
                hour12: true 
            }));
            setCurrentDateTime(now.toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            }));
        };
        updateTime();
        const interval = setInterval(updateTime, 1000);
        return () => clearInterval(interval);
    }, []);

    const resetFlow = () => {
        setStep(1);
        setSelectedDepartment(null);
        setSelectedDepartmentName('');
        setSelectedService(null);
        setSelectedServiceName('');
        setServices([]);
        setTicketData(null);
        setQrScanned(false);
        setTempToken('');
    };

    // After print dialog closes, go back to step 1
    useEffect(() => {
        const onAfterPrint = () => resetFlow();
        window.addEventListener('afterprint', onAfterPrint);
        return () => window.removeEventListener('afterprint', onAfterPrint);
    }, []);

    const qrTransport = useMemo<'sse' | 'polling'>(() => {
        const raw = String(
            (import.meta as any).env?.VITE_QRSCAN_TRANSPORT ?? '',
        ).toLowerCase();
        if (raw === 'sse' || raw === 'polling') return raw;
        return (import.meta as any).env?.PROD ? 'polling' : 'sse';
    }, []);

    useEffect(() => {
        if (step !== 5 || !tempToken) return;

        if (qrTransport === 'sse') {
            const es = new EventSource(
                `/api/qr-scan/check/sse?token=${encodeURIComponent(tempToken)}`,
            );
            es.addEventListener('status', (e: MessageEvent) => {
                try {
                    const data = JSON.parse(e.data);
                    if (data.scanned) {
                        es.close();
                        setQrScanned(true);
                        setTimeout(() => {
                            window.location.replace('/display/users-ticket');
                        }, 5000);
                    }
                } catch (error) {
                    console.error('Error parsing QR scan SSE', error);
                }
            });
            es.onerror = () => es.close();
            return () => es.close();
        }

        let cancelled = false;
        const check = async () => {
            try {
                const res = await axios.get('/api/queue/ticket-status', {
                    params: { token: tempToken },
                    headers: { 'Cache-Control': 'no-store' },
                });
                const scanned = Boolean(res.data?.ticket?.qrScanned);
                if (!cancelled && scanned) {
                    setQrScanned(true);
                    setTimeout(() => {
                        window.location.replace('/display/users-ticket');
                    }, 5000);
                }
            } catch {
                return;
            }
        };

        void check();
        const timer = window.setInterval(() => {
            if (!cancelled) void check();
        }, 1500);
        return () => {
            cancelled = true;
            window.clearInterval(timer);
        };
    }, [qrTransport, step, tempToken]);

    // Load departments on mount
    useEffect(() => {
        const loadDepartments = async () => {
            try {
                const res = await axios.get<{ departments: Department[] }>('/api/departments');
                setDepartments(res.data.departments ?? []);
            } catch (err) {
                console.error('Failed to fetch departments:', err);
                toast.error('Failed to load departments');
            } finally {
                setLoadingDepartments(false);
            }
        };
        loadDepartments();
    }, []);

    // Load branding
    useEffect(() => {
        const loadBranding = async () => {
            try {
                const res = await axios.get<{ settings: LoginSettings }>('/api/settings/login');
                if (res.data?.settings) {
                    setBranding(res.data.settings);
                    
                    // Update favicon if available
                    if (res.data.settings.faviconUrl) {
                        const link = document.querySelector("link[rel*='icon']") as HTMLLinkElement || document.createElement('link') as HTMLLinkElement;
                        link.type = 'image/x-icon';
                        link.rel = 'shortcut icon';
                        link.href = res.data.settings.faviconUrl;
                        document.getElementsByTagName('head')[0].appendChild(link);
                    }
                }
            } catch (error) {
                console.error('Failed to load branding:', error);
                setBranding(null);
            }
        };
        loadBranding();
    }, []);

    // Load services when department is selected
    const handleDepartmentSelect = async (deptId: number, deptName: string) => {
        setSelectedDepartment(deptId);
        setSelectedDepartmentName(deptName);
        setLoadingServices(true);

        try {
            const res = await axios.get<Service[]>('/api/services', {
                params: { activeOnly: 'true', departmentId: deptId }
            });
            setServices(res.data ?? []);
        } catch (err) {
            console.error('Failed to fetch services:', err);
            toast.error('Failed to load services');
        } finally {
            setLoadingServices(false);
        }

        setStep(2);
    };

    const handleServiceSelect = (serviceId: number, serviceName: string) => {
        setSelectedService(serviceId);
        setSelectedServiceName(serviceName);
        setStep(3);
    };

    const handleGenerateTicket = async (method: "print" | "mobile") => {
        if (!selectedService) {
            toast.error("Please select a service first.");
            return;
        }

        setIsGenerating(true);

        try {
            const res = await axios.post<GenerateTicketResponse>('/api/queue/generate-ticket', {
                serviceid: selectedService
            });

            if (res.data.status !== 'success') {
                console.error('API Error:', res.data);
                toast.error(res.data.message || 'Failed to generate ticket');
                return;
            }

            const waitingAhead = Math.max(0, res.data.waiting - 1);
            const selectedServiceObj = services.find(s => s.ServiceID === selectedService);
            const newTicket: TicketData = {
                ticketNumber: res.data.ticketNumber,
                waiting: waitingAhead,
                token: res.data.token,
                queueId: res.data.queueId,
                position: res.data.waiting,
                preferredPrefix: selectedServiceObj?.Prefix ?? '',
            };

            setTicketData(newTicket);

            if (method === 'print') {
                setStep(4);
                toast.success('✅ Ticket generated successfully!');
            } else {
                setTempToken(res.data.token);
                try {
                    await axios.post('/api/qr-scan/create', {
                        token: res.data.token
                    });
                } catch (error) {
                    console.error('Failed to create QR scan record:', error);
                }
                setStep(5);
                toast.success('✅ QR Code ready! Scan to open your ticket.');
            }
        } catch (err) {
            console.error('Failed to process request:', err);
            toast.error('Error processing request');
        } finally {
            setIsGenerating(false);
        }
    };

    const handleBack = () => {
        setStep(Math.max(1, step - 1));
        if (step === 2) {
            setSelectedDepartment(null);
            setSelectedDepartmentName('');
            setServices([]);
        } else if (step === 3) {
            setSelectedService(null);
            setSelectedServiceName('');
        }
    };

    const handlePrint = () => window.print();

    // Generate ticket URL
    const ticketUrl = tempToken ? `${window.location.origin}/ticket?token=${encodeURIComponent(tempToken)}` : '';

    return (
        <>
            <Head title={branding?.appName ? `Generate Ticket - ${branding.appName}` : 'Generate Ticket'} />
            
            {step === 1 && (
                <Step1DepartmentSelection
                    departments={departments}
                    loading={loadingDepartments}
                    onSelectDepartment={handleDepartmentSelect}
                    branding={branding || undefined}
                />
            )}

            {step === 2 && (
                <Step2ServiceSelection
                    services={services}
                    loading={loadingServices}
                    departmentName={selectedDepartmentName}
                    onSelectService={handleServiceSelect}
                    onBack={handleBack}
                    branding={branding || undefined}
                />
            )}

            {step === 3 && (
                <Step3MethodSelection
                    departmentName={selectedDepartmentName}
                    serviceName={selectedServiceName}
                    isGenerating={isGenerating}
                    onSelectMethod={handleGenerateTicket}
                    onBack={handleBack}
                    branding={branding || undefined}
                />
            )}

            {step === 4 && ticketData && (
                <Step4PrintTicket
                    ticketData={ticketData}
                    departmentName={selectedDepartmentName}
                    serviceName={selectedServiceName}
                    currentTime={currentTime}
                    currentDateTime={currentDateTime}
                    isMounted={isMounted}
                    onPrint={handlePrint}
                    onReset={resetFlow}
                    branding={branding || undefined}
                />
            )}

            {step === 5 && (
                <Step5MobileTicket
                    ticketData={ticketData}
                    departmentName={selectedDepartmentName}
                    serviceName={selectedServiceName}
                    ticketUrl={ticketUrl}
                    qrScanned={qrScanned}
                    onReset={resetFlow}
                    branding={branding || undefined}
                />
            )}
        </>
    );
}
