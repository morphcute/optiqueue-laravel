"use client";

import { useState, useEffect, useMemo } from "react";
import toast, { Toaster } from "react-hot-toast";
import QRCode from "react-qr-code";
import {
  Printer,
  Smartphone,
  ChevronRight,
  ChevronLeft,
  Check,
  Clock,
  Users,
  Zap,
  AlertCircle,
} from "lucide-react";

interface Department {
  departmentId: number;
  name: string;
}

interface Service {
  ServiceID: number;
  Name: string;
  Prefix: string;
  DefaultNumber: number;
}

interface TicketData {
  ticketNumber: string;
  waiting: number;
  token: string;
  queueId: number;
  position: number;
}

export default function GenerateTicketPage() {
  const [step, setStep] = useState(1);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<number | null>(
    null
  );
  const [selectedDepartmentName, setSelectedDepartmentName] = useState("");
  const [selectedService, setSelectedService] = useState<number | null>(null);
  const [selectedServiceName, setSelectedServiceName] = useState("");
  const [ticketData, setTicketData] = useState<TicketData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [ticketMethod, setTicketMethod] = useState<"print" | "mobile" | null>(
    null
  );
  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [loadingServices, setLoadingServices] = useState(false);

  const resetFlow = () => {
    setStep(1);
    setSelectedDepartment(null);
    setSelectedDepartmentName("");
    setSelectedService(null);
    setSelectedServiceName("");
    setServices([]);
    setTicketData(null);
    setTicketMethod(null);
  };

  // After print dialog closes (Print OR Cancel), go back to step 1.
  useEffect(() => {
    const onAfterPrint = () => resetFlow();
    window.addEventListener("afterprint", onAfterPrint);
    return () => window.removeEventListener("afterprint", onAfterPrint);
  }, []);

  // Load departments on mount
  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const res = await fetch("/api/departments");
        const data = await res.json();
        setDepartments(data.departments || []);
      } catch (err) {
        console.error("Failed to fetch departments:", err);
        toast.error("Failed to load departments");
      } finally {
        setLoadingDepartments(false);
      }
    };

    loadDepartments();
  }, []);

  // Load services when department is selected
  const handleDepartmentSelect = async (deptId: number, deptName: string) => {
    setSelectedDepartment(deptId);
    setSelectedDepartmentName(deptName);
    setLoadingServices(true);

    try {
      const res = await fetch(`/api/services?departmentId=${deptId}`);
      const data = await res.json();
      setServices(data.services || []);
    } catch (err) {
      console.error("Failed to fetch services:", err);
      toast.error("Failed to load services");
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

    setTicketMethod(method);
    setIsGenerating(true);

    try {
      const res = await fetch("/api/queue/generate-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceid: selectedService,
        }),
      });

      const data = await res.json();

      if (data.status === "success") {
        const waitingAhead = Math.max(0, data.waiting - 1);

        setTicketData({
          ticketNumber: data.ticketNumber,
          waiting: waitingAhead,
          token: data.token,
          queueId: data.queueId,
          position: data.waiting,
        });

        setStep(method === "print" ? 4 : 5);
        toast.success("✅ Ticket generated successfully!");
      } else {
        console.error("API Error:", data);
        toast.error(data.message || "Failed to generate ticket");
      }
    } catch (err) {
      console.error("Failed to generate ticket:", err);
      toast.error("Error generating ticket");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleBack = () => {
    setStep(Math.max(1, step - 1));
    if (step === 2) {
      setSelectedDepartment(null);
      setSelectedDepartmentName("");
      setServices([]);
    } else if (step === 3) {
      setSelectedService(null);
      setSelectedServiceName("");
    }
  };

  const handlePrint = () => window.print();

  // Build QR URL using LAN/production base so phones can open it
  const ticketUrl = useMemo(() => {
    if (!ticketData?.token) return "";
    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ?? window.location.origin;
    return `${baseUrl}/ticket?token=${encodeURIComponent(ticketData.token)}`;
  }, [ticketData?.token]);

  // ==================== STEP 4: PRINT TICKET ====================
  if (step === 4 && ticketData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
        <Toaster position="top-center" />
        <div className="max-w-2xl mx-auto">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-6 rounded-t-2xl flex justify-between items-center shadow-xl">
            <div>
              <h1 className="text-2xl font-bold">Ticket Ready!</h1>
              <p className="text-blue-100 text-sm mt-1">
                Your ticket is ready to print
              </p>
            </div>
            <button
              onClick={resetFlow}
              className="bg-white text-blue-600 px-6 py-2 rounded-lg font-bold hover:bg-blue-50 transition-colors flex items-center gap-2 touch-manipulation"
            >
              <ChevronLeft className="w-4 h-4" />
              New Ticket
            </button>
          </div>

          <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-8 border border-slate-700">
            <div className="flex items-center justify-center mb-8 pb-8 border-b border-slate-700">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-blue-700 rounded-full mr-6 flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-2xl">M</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  MANUEL S. ENVERGA UNIVERSITY
                </h2>
                <p className="text-sm text-slate-300">
                  FOUNDATION-CANDELARIA, INC.
                </p>
              </div>
            </div>

            <div className="bg-slate-700/50 rounded-xl p-6 mb-8 border border-slate-600">
              <div className="grid grid-cols-2 gap-6 mb-6">
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Department
                  </p>
                  <p className="text-lg font-bold text-white">
                    {selectedDepartmentName}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Service
                  </p>
                  <p className="text-lg font-bold text-white">
                    {selectedServiceName}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-2 text-slate-300">
                  <Clock className="w-4 h-4 text-blue-400" />
                  <span>{new Date().toLocaleTimeString()}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <Users className="w-4 h-4 text-blue-400" />
                  <span>{ticketData.waiting} ahead in queue</span>
                </div>
              </div>
            </div>

            <button
              onClick={handlePrint}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-6 rounded-xl font-bold text-xl hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-center gap-3 touch-manipulation"
            >
              <Printer className="w-6 h-6" />
              Print Ticket
            </button>

            <p className="text-center text-slate-400 text-sm mt-4">
              After the print dialog closes, the kiosk will return to the start.
            </p>
          </div>
        </div>

        {/* PRINTABLE TICKET */}
        <div id="printable-ticket" className="hidden print:block print:p-8 bg-white">
          <div className="text-center">
            <div className="flex items-center justify-center mb-6">
              <div className="w-16 h-16 bg-blue-600 rounded-full mr-4" />
              <div className="text-left">
                <h2 className="text-2xl font-bold">
                  MANUEL S. ENVERGA UNIVERSITY
                </h2>
                <p className="text-sm">FOUNDATION - CANDELARIA INC.</p>
              </div>
            </div>

            <div className="border-y-4 border-gray-300 py-8 my-8">
              <p className="text-sm text-gray-600 mb-2">Ticket Number</p>
              <p className="text-8xl font-bold text-blue-600 my-6">
                {ticketData.ticketNumber}
              </p>
              <p className="text-lg text-gray-700">
                {new Date().toLocaleString("en-US", {
                  year: "numeric",
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })}
              </p>
            </div>

            <p className="text-xl font-semibold mb-6">
              People waiting ahead: {ticketData.waiting}
            </p>

            <div className="mb-6">
              <p className="text-lg font-semibold mb-2">
                {selectedDepartmentName}
              </p>
              <p className="text-base text-gray-700">{selectedServiceName}</p>
            </div>
          </div>
        </div>

        <style jsx global>{`
          @media print {
            body * {
              visibility: hidden;
            }
            #printable-ticket,
            #printable-ticket * {
              visibility: visible;
            }
            #printable-ticket {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
            }
          }
        `}</style>
      </div>
    );
  }

  // ==================== STEP 5: MOBILE QR CODE ====================
  if (step === 5 && ticketData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
        <Toaster position="top-center" />
        <div className="max-w-2xl mx-auto">
          <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-8 py-6 rounded-t-2xl shadow-xl">
            <h1 className="text-2xl font-bold">Scan to Get Your Ticket</h1>
            <p className="text-purple-100 text-sm mt-1">
              Use your phone camera to open your ticket
            </p>
          </div>

          <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-8 border border-slate-700">
            <div className="flex items-center justify-center mb-8 pb-8 border-b border-slate-700">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-600 to-purple-700 rounded-full mr-6 flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-2xl">M</span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">
                  MANUEL S. ENVERGA UNIVERSITY
                </h2>
                <p className="text-sm text-slate-300">
                  FOUNDATION-CANDELARIA, INC.
                </p>
              </div>
            </div>

            <div className="flex flex-col items-center gap-4 mb-8">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <Check className="w-7 h-7 text-emerald-400" />
              </div>
              <p className="text-lg font-semibold text-white">
                Ticket sent to your phone
              </p>
              <p className="text-sm text-slate-400 text-center max-w-md">
                Keep the ticket page open on your device to track your position
                and hear announcements when your number is called.
              </p>
            </div>

            <div className="text-center mb-8">
              <p className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">
                Service
              </p>
              <p className="text-2xl font-bold text-white mb-6">
                {selectedServiceName}
              </p>

              <div className="flex flex-col items-center my-4">
                <div className="bg-white p-5 inline-block border-4 border-purple-500 rounded-2xl shadow-xl">
                  <QRCode value={ticketUrl} size={230} level="H" />
                </div>

                <div className="flex items-center justify-center gap-2 mt-4">
                  <button
                    onClick={() =>
                      ticketUrl && navigator.clipboard.writeText(ticketUrl)
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-700 text-xs text-slate-200 hover:bg-slate-600 touch-manipulation"
                  >
                    <Zap className="w-3 h-3" />
                    Copy ticket link
                  </button>
                </div>

                <p className="text-sm text-slate-400 mt-4">
                  Scan the QR with your phone camera or QR app to open your
                  live ticket status.
                </p>
              </div>
            </div>

            <div className="bg-purple-900/30 border border-purple-500/30 rounded-xl p-6 mb-8">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
                Your Ticket Details
              </p>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-slate-400 mb-1">Ticket #</p>
                  <p className="text-2xl font-bold text-purple-400">
                    {ticketData.ticketNumber}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-400 mb-1">Position</p>
                  <p className="text-2xl font-bold text-purple-400">
                    #{ticketData.position}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-400 mb-1">Ahead</p>
                  <p className="text-2xl font-bold text-purple-400">
                    {ticketData.waiting}
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={resetFlow}
              className="w-full bg-gradient-to-r from-purple-600 to-purple-700 text-white py-4 rounded-xl font-bold hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2 touch-manipulation"
            >
              <Check className="w-5 h-5" />
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== STEP 3: SELECT METHOD ====================
  if (step === 3) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
        <Toaster position="top-center" />
        <div className="max-w-2xl mx-auto">
          <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white px-8 py-6 rounded-t-2xl flex justify-between items-center shadow-xl">
            <div>
              <h1 className="text-2xl font-bold">
                How would you like your ticket?
              </h1>
              <p className="text-emerald-100 text-sm mt-1">
                Choose your preferred method
              </p>
            </div>
            <button
              onClick={handleBack}
              className="bg-white text-emerald-600 px-6 py-2 rounded-lg font-bold hover:bg-emerald-50 transition-colors flex items-center gap-2 touch-manipulation"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          </div>

          <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-8 border border-slate-700">
            <div className="flex items-center justify-center mb-8 pb-8 border-b border-slate-700">
              <div className="w-20 h-20 bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-full mr-6 flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-2xl">M</span>
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">
                  MANUEL S. ENVERGA UNIVERSITY
                </h2>
                <p className="text-sm text-slate-300">
                  FOUNDATION-CANDELARIA, INC.
                </p>
              </div>
            </div>

            <div className="bg-slate-700/50 rounded-xl p-4 mb-6 border border-slate-600 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <Users className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="text-sm">
                <p className="text-slate-300">
                  You are about to join the{" "}
                  <span className="font-semibold text-white">
                    {selectedServiceName}
                  </span>{" "}
                  queue in {selectedDepartmentName}.
                </p>
                <p className="text-slate-400">
                  Your exact position will be shown on the ticket.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <button
                onClick={() => handleGenerateTicket("print")}
                disabled={isGenerating}
                className="group relative overflow-hidden rounded-2xl p-8 bg-gradient-to-br from-blue-600 to-blue-700 text-white hover:shadow-2xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 touch-manipulation"
              >
                <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
                <div className="relative z-10 flex flex-col items-center gap-4">
                  <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center group-hover:bg-white/30 transition-colors">
                    <Printer className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl mb-2">Print Ticket</h3>
                    <p className="text-sm text-blue-100">
                      Get a physical paper ticket
                    </p>
                  </div>
                  {isGenerating && <Zap className="w-5 h-5 animate-spin" />}
                </div>
              </button>

              <button
                onClick={() => handleGenerateTicket("mobile")}
                disabled={isGenerating}
                className="group relative overflow-hidden rounded-2xl p-8 bg-gradient-to-br from-purple-600 to-purple-700 text-white hover:shadow-2xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 touch-manipulation"
              >
                <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
                <div className="relative z-10 flex flex-col items-center gap-4">
                  <div className="w-16 h-16 bg-white/20 rounded-xl flex items-center justify-center group-hover:bg-white/30 transition-colors">
                    <Smartphone className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl mb-2">Mobile Ticket</h3>
                    <p className="text-sm text-purple-100">
                      Scan QR with your phone
                    </p>
                  </div>
                  {isGenerating && <Zap className="w-5 h-5 animate-spin" />}
                </div>
              </button>
            </div>

            <p className="text-center text-slate-400 text-sm mt-8">
              Both methods work equally. Choose whichever you prefer.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ==================== STEP 2: SELECT SERVICE ====================
  if (step === 2) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
        <Toaster position="top-center" />
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-amber-600 to-amber-700 text-white px-8 py-6 rounded-t-2xl flex justify-between items-center shadow-xl">
            <div>
              <h1 className="text-2xl font-bold">Select a Service</h1>
              <p className="text-amber-100 text-sm mt-1">
                Choose from available services
              </p>
            </div>
            <button
              onClick={handleBack}
              className="bg-white text-amber-600 px-6 py-2 rounded-lg font-bold hover:bg-amber-50 transition-colors flex items-center gap-2 touch-manipulation"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          </div>

          <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-8 border border-slate-700">
            <div className="flex items-center justify-center mb-8 pb-8 border-b border-slate-700">
              <div className="w-20 h-20 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full mr-6 flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-2xl">M</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  MANUEL S. ENVERGA UNIVERSITY
                </h2>
                <p className="text-sm text-slate-300">
                  FOUNDATION-CANDELARIA, INC.
                </p>
              </div>
            </div>

            <div className="mb-8">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Department
              </p>
              <p className="text-3xl font-bold text-white">
                {selectedDepartmentName}
              </p>
            </div>

            <div className="space-y-3">
              {loadingServices ? (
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
                    onClick={() =>
                      handleServiceSelect(service.ServiceID, service.Name)
                    }
                    className="w-full group relative overflow-hidden bg-gradient-to-r from-amber-600 to-amber-700 text-white py-5 px-8 rounded-xl font-bold text-lg hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-between touch-manipulation"
                  >
                    <span>{service.Name}</span>
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== STEP 1: SELECT DEPARTMENT ====================
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <Toaster position="top-center" />
      <div className="max-w-6xl mx-auto">
        <div className="bg-gradient-to-r from-cyan-600 to-cyan-700 text-white px-8 py-6 rounded-t-2xl shadow-xl">
          <h1 className="text-3xl font-bold">Queue Management System</h1>
          <p className="text-cyan-100 text-sm mt-1">
            Select a department to get started
          </p>
        </div>

        <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-12 border border-slate-700">
          <div className="flex items-center justify-center mb-12 pb-12 border-b border-slate-700">
            <div className="w-24 h-24 bg-gradient-to-br from-cyan-600 to-cyan-700 rounded-full mr-8 flex items-center justify-center shadow-xl">
              <span className="text-white font-bold text-4xl">M</span>
            </div>
            <div>
              <h2 className="text-3xl font-bold text-white">
                MANUEL S. ENVERGA UNIVERSITY
              </h2>
              <p className="text-lg text-slate-300 mt-2">
                FOUNDATION-CANDELARIA, INC.
              </p>
              <p className="text-sm text-slate-400 mt-1">Quezon, Philippines</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-8">
            {loadingDepartments ? (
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
                    handleDepartmentSelect(dept.departmentId, dept.name)
                  }
                  className="group relative overflow-hidden bg-gradient-to-br from-cyan-600 to-cyan-700 text-white py-12 px-6 rounded-2xl font-bold text-lg hover:shadow-2xl hover:scale-105 transition-all duration-300 uppercase tracking-wider touch-manipulation"
                >
                  <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
                  <span className="relative z-10">{dept.name}</span>
                </button>
              ))
            )}
          </div>

          <div className="text-center text-slate-400 text-sm space-y-2 pt-8 border-t border-slate-700">
            <p>
              Welcome to the Manuel S. Enverga University Foundation -
              Candelaria Inc. Queuing System.
            </p>
            <p>We are committed to providing efficient and courteous service.</p>
            <p className="text-xs text-slate-500 mt-4">
              © 2025 Manuel S. Enverga University Foundation - Candelaria Inc.
              All Rights Reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
