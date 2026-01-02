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
  preferredPrefix: string; // NEW
}

// Format time in Manila timezone
function formatManilaTime(date: Date) {
  return date.toLocaleTimeString("en-US", {
    timeZone: "Asia/Manila",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

// Format date and time in Manila timezone
function formatManilaDateTime(date: Date) {
  return date.toLocaleString("en-US", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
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
  const [qrScanned, setQrScanned] = useState(false);
  const [tempToken, setTempToken] = useState<string>("");

  const [currentTime, setCurrentTime] = useState<string>("");
  const [currentDateTime, setCurrentDateTime] = useState<string>("");
  const [isMounted, setIsMounted] = useState(false);

  const selectedServiceObj = useMemo(
    () => services.find((s) => s.ServiceID === selectedService) || null,
    [services, selectedService]
  );

  // Set mounted flag and update Manila time
  useEffect(() => {
    setIsMounted(true);

    const updateTime = () => {
      const now = new Date();
      setCurrentTime(formatManilaTime(now));
      setCurrentDateTime(formatManilaDateTime(now));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);

    return () => clearInterval(interval);
  }, []);

  const resetFlow = () => {
    setStep(1);
    setSelectedDepartment(null);
    setSelectedDepartmentName("");
    setSelectedService(null);
    setSelectedServiceName("");
    setServices([]);
    setTicketData(null);
    setTicketMethod(null);
    setQrScanned(false);
    setTempToken("");
  };

  // After print dialog closes, go back to step 1
  useEffect(() => {
    const onAfterPrint = () => resetFlow();
    window.addEventListener("afterprint", onAfterPrint);
    return () => window.removeEventListener("afterprint", onAfterPrint);
  }, []);

  // Poll for QR scan status when on mobile ticket screen (Step 5)
  useEffect(() => {
    if (step !== 5 || !tempToken) return;

    console.log("🔍 Starting QR scan polling for token:", tempToken);

    let pollInterval: NodeJS.Timeout;
    let isPolling = true;

    const checkQRScanStatus = async () => {
      if (!isPolling) return;

      try {
        const response = await fetch(
          `/api/qr-scan/check?token=${encodeURIComponent(tempToken)}`
        );
        const data = await response.json();

        console.log("📊 Polling response:", data);

        if (data.scanned) {
          isPolling = false;
          clearInterval(pollInterval);

          console.log("✅ QR Code was scanned! Generating ticket...");

          // NOW GENERATE THE TICKET
          await generateActualTicket();
        }
      } catch (error) {
        console.error("❌ Error checking QR scan status:", error);
      }
    };

    checkQRScanStatus();
    pollInterval = setInterval(checkQRScanStatus, 2000);

    return () => {
      console.log("🛑 Stopping QR scan polling");
      isPolling = false;
      clearInterval(pollInterval);
    };
  }, [step, tempToken]);

  // Generate actual ticket after QR scan
  const generateActualTicket = async () => {
    if (!selectedService) return;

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
          preferredPrefix: selectedServiceObj?.Prefix ?? "",
        });

        // Show success state
        setQrScanned(true);

        // Redirect after 5 seconds
        setTimeout(() => {
          console.log("🔄 Redirecting to: /display/users-ticket");
          window.location.replace("/display/users-ticket");
        }, 5000);
      } else {
        console.error("API Error:", data);
        toast.error(data.message || "Failed to generate ticket");
      }
    } catch (err) {
      console.error("Failed to generate ticket:", err);
      toast.error("Error generating ticket");
    }
  };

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
      if (method === "print") {
        // For print, generate ticket immediately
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
            preferredPrefix: selectedServiceObj?.Prefix ?? "",
          });

          setStep(4);
          toast.success("✅ Ticket generated successfully!");
        } else {
          console.error("API Error:", data);
          toast.error(data.message || "Failed to generate ticket");
        }
      } else {
        // For mobile, just generate a temporary token for QR
        // NO TICKET GENERATION YET - only after scan
        const randomToken =
          Math.random().toString(36).substring(2, 15) +
          Math.random().toString(36).substring(2, 15);

        setTempToken(randomToken);

        // Create QR scan record
        try {
          await fetch("/api/qr-scan/create", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: randomToken }),
          });
        } catch (error) {
          console.error("Failed to create QR scan record:", error);
        }

        setStep(5);
        toast.success("✅ QR Code ready! Scan to generate ticket.");
      }
    } catch (err) {
      console.error("Failed to process request:", err);
      toast.error("Error processing request");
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

  const ticketUrl = useMemo(() => {
    if (!tempToken) return "";
    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL ?? window.location.origin;
    return `${baseUrl}/ticket?token=${encodeURIComponent(tempToken)}`;
  }, [tempToken]);

  // ==================== STEP 4: PRINT TICKET ====================
  if (step === 4 && ticketData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 sm:p-6">
        <Toaster position="top-center" />
        <div className="max-w-2xl mx-auto">
          {/* header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 sm:px-8 py-4 sm:py-6 rounded-t-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 shadow-xl">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">Ticket Ready!</h1>
              <p className="text-blue-100 text-xs sm:text-sm mt-1">
                Your ticket is ready to print
              </p>
            </div>
            <button
              onClick={resetFlow}
              className="bg-white text-blue-600 px-4 sm:px-6 py-2 rounded-lg font-bold hover:bg-blue-50 transition-colors flex items-center gap-2 touch-manipulation text-sm sm:text-base"
            >
              <ChevronLeft className="w-4 h-4" />
              New Ticket
            </button>
          </div>

          {/* main card */}
          <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-4 sm:p-8 border border-slate-700">
            {/* Header logo */}
            <div className="flex flex-col sm:flex-row items-center justify-center mb-6 sm:mb-8 pb-6 sm:pb-8 border-b border-slate-700 text-center sm:text-left">
              <div className="w-16 sm:w-20 h-16 sm:h-20 bg-gradient-to-br from-blue-600 to-blue-700 rounded-full mb-4 sm:mb-0 sm:mr-6 flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xl sm:text-2xl">
                  M
                </span>
              </div>
              <div>
                <h2 className="text-base sm:text-xl font-bold text-white">
                  MANUEL S. ENVERGA UNIVERSITY
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  FOUNDATION-CANDELARIA, INC.
                </p>
              </div>
            </div>

            {/* info */}
            <div className="bg-slate-700/50 rounded-xl p-4 sm:p-6 mb-6 sm:mb-8 border border-slate-600">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6 text-center">
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Department
                  </p>
                  <p className="text-base sm:text-lg font-bold text-white">
                    {selectedDepartmentName}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Service
                  </p>
                  <p className="text-base sm:text-lg font-bold text-white">
                    {selectedServiceName}
                  </p>
                </div>
              </div>

              <div className="bg-blue-600/30 border border-blue-500/50 rounded-lg p-4 sm:p-6 mb-4 sm:mb-6 text-center">
                <p className="text-xs font-semibold text-blue-300 uppercase tracking-wider mb-3">
                  Your Ticket Number
                </p>
                <p className="text-4xl sm:text-6xl font-black text-blue-300 font-mono tracking-wider">
                  {ticketData.preferredPrefix}
                  {ticketData.ticketNumber}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs sm:text-sm text-center">
                <div className="flex flex-col items-center gap-2 text-slate-300">
                  <Clock className="w-4 h-4 text-blue-400" />
                  <span>{isMounted ? currentTime : "Loading..."}</span>
                </div>
                <div className="flex flex-col items-center gap-2 text-slate-300">
                  <Users className="w-4 h-4 text-blue-400" />
                  <span>{ticketData.waiting} ahead</span>
                </div>
              </div>
            </div>

            <button
              onClick={handlePrint}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-4 sm:py-6 rounded-xl font-bold text-lg sm:text-xl hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-center gap-3 touch-manipulation"
            >
              <Printer className="w-5 h-5 sm:w-6 sm:h-6" />
              Print Ticket
            </button>

            <p className="text-center text-slate-400 text-xs sm:text-sm mt-4">
              After the print dialog closes, the kiosk will return to the
              start.
            </p>
          </div>
        </div>

        {/* Printable ticket */}
        <div
          id="printable-ticket"
          className="hidden print:block print:p-8 bg-white"
        >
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
                {ticketData.preferredPrefix}
                {ticketData.ticketNumber}
              </p>
              <p className="text-lg text-gray-700">
                {isMounted ? currentDateTime : ""}
              </p>
            </div>

            <p className="text-xl font-semibold mb-6">
              People waiting ahead: {ticketData.waiting}
            </p>

            <div className="mb-6">
              <p className="text-lg font-semibold mb-2">
                {selectedDepartmentName}
              </p>
              <p className="text-base text-gray-700">
                {selectedServiceName}
              </p>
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
  if (step === 5) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 sm:p-6">
        <Toaster position="top-center" />
        <div className="max-w-2xl mx-auto">
          {/* header */}
          <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white px-4 sm:px-8 py-4 sm:py-6 rounded-t-2xl shadow-xl">
            <h1 className="text-xl sm:text-2xl font-bold">
              {!qrScanned ? "Scan to Get Your Ticket" : "Ticket Generated!"}
            </h1>
            <p className="text-purple-100 text-xs sm:text-sm mt-1">
              {!qrScanned
                ? "Use your phone camera to open your ticket"
                : "Your ticket has been created"}
            </p>
          </div>

          <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-4 sm:p-8 border border-slate-700">
            {/* logo */}
            <div className="flex flex-col sm:flex-row items-center justify-center mb-6 sm:mb-8 pb-6 sm:pb-8 border-b border-slate-700 text-center sm:text-left">
              <div className="w-16 sm:w-20 h-16 sm:h-20 bg-gradient-to-br from-purple-600 to-purple-700 rounded-full mb-4 sm:mb-0 sm:mr-6 flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xl sm:text-2xl">
                  M
                </span>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white">
                  MANUEL S. ENVERGA UNIVERSITY
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  FOUNDATION-CANDELARIA, INC.
                </p>
              </div>
            </div>

            {/* description - DYNAMIC BASED ON SCAN STATUS */}
            <div className="flex flex-col items-center gap-3 sm:gap-4 mb-6 sm:mb-8">
              {!qrScanned ? (
                <>
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-emerald-500/20 flex items-center justify-center animate-pulse">
                    <Smartphone className="w-6 h-6 sm:w-7 sm:h-7 text-emerald-400" />
                  </div>
                  <p className="text-base sm:text-lg font-semibold text-white">
                    Waiting for QR scan...
                  </p>
                  <p className="text-xs sm:text-sm text-slate-400 text-center max-w-md px-4">
                    Scan the QR code with your phone. Your ticket will be
                    generated automatically after scanning.
                  </p>
                </>
              ) : (
                <>
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-green-500/30 flex items-center justify-center animate-bounce">
                    <Check className="w-6 h-6 sm:w-7 sm:h-7 text-green-400" />
                  </div>
                  <p className="text-base sm:text-lg font-semibold text-green-400">
                    QR Code Scanned Successfully! ✓
                  </p>
                  <p className="text-xs sm:text-sm text-slate-300 text-center max-w-md px-4">
                    Ticket generated! Returning to start in 5 seconds...
                  </p>
                </>
              )}
            </div>

            {/* Show QR Code when not scanned */}
            {!qrScanned && (
              <>
                <div className="text-center mb-6 sm:mb-8">
                  <p className="text-xs sm:text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 sm:mb-4">
                    Service
                  </p>
                  <p className="text-xl sm:text-2xl font-bold text-white mb-4 sm:mb-6 px-4">
                    {selectedServiceName}
                  </p>

                  <div className="flex flex-col items-center my-4">
                    <div className="bg-white p-3 sm:p-5 inline-block border-4 border-purple-500 rounded-2xl shadow-xl">
                      <QRCode
                        value={ticketUrl}
                        size={180}
                        className="sm:w-[230px] sm:h-[230px]"
                        level="H"
                      />
                    </div>

                    <div className="flex items-center justify-center gap-2 mt-4">
                      <button
                        onClick={() =>
                          ticketUrl && navigator.clipboard.writeText(ticketUrl)
                        }
                        className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full bg-slate-700 text-xs text-slate-200 hover:bg-slate-600 touch-manipulation"
                      >
                        <Zap className="w-3 h-3" />
                        Copy ticket link
                      </button>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-400 mt-4 px-4">
                      Scan the QR code to generate your ticket instantly.
                    </p>
                  </div>
                </div>

                <button
                  onClick={resetFlow}
                  className="w-full bg-gradient-to-r from-purple-600 to-purple-700 text-white py-3 sm:py-4 rounded-xl font-bold text-base sm:text-lg hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2 touch-manipulation"
                >
                  <Check className="w-5 h-5" />
                  Cancel & Start Over
                </button>
              </>
            )}

            {/* Show ticket details after scan */}
            {qrScanned && ticketData && (
              <div className="bg-purple-900/30 border border-purple-500/30 rounded-xl p-4 sm:p-6">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 sm:mb-4 text-center">
                  Generated Ticket Details
                </p>
                <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-4">
                  <div className="text-center">
                    <p className="text-xs sm:text-sm text-slate-400 mb-1">
                      Ticket #
                    </p>
                    <p className="text-lg sm:text-2xl font-bold text-green-400">
                      {ticketData.preferredPrefix}
                      {ticketData.ticketNumber}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs sm:text-sm text-slate-400 mb-1">
                      Position
                    </p>
                    <p className="text-lg sm:text-2xl font-bold text-green-400">
                      #{ticketData.position}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs sm:text-sm text-slate-400 mb-1">
                      Ahead
                    </p>
                    <p className="text-lg sm:text-2xl font-bold text-green-400">
                      {ticketData.waiting}
                    </p>
                  </div>
                </div>
                <div className="text-center mt-4 pt-4 border-t border-slate-700">
                  <p className="text-xs text-slate-400">Department</p>
                  <p className="text-sm font-semibold text-white mt-1">
                    {selectedDepartmentName}
                  </p>
                  <p className="text-xs text-slate-400 mt-2">Service</p>
                  <p className="text-sm font-semibold text-white mt-1">
                    {selectedServiceName}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== STEP 3: SELECT METHOD ====================
  if (step === 3) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 sm:p-6">
        <Toaster position="top-center" />
        <div className="max-w-2xl mx-auto">
          {/* header */}
          <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white px-4 sm:px-8 py-4 sm:py-6 rounded-t-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 shadow-xl">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">
                How would you like your ticket?
              </h1>
              <p className="text-emerald-100 text-xs sm:text-sm mt-1">
                Choose your preferred method
              </p>
            </div>
            <button
              onClick={handleBack}
              className="bg-white text-emerald-600 px-4 sm:px-6 py-2 rounded-lg font-bold hover:bg-emerald-50 transition-colors flex items-center gap-2 touch-manipulation text-sm sm:text-base"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          </div>

          <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-4 sm:p-8 border border-slate-700">
            {/* logo */}
            <div className="flex flex-col sm:flex-row items-center justify-center mb-6 sm:mb-8 pb-6 sm:pb-8 border-b border-slate-700 text-center sm:text-left">
              <div className="w-16 sm:w-20 h-16 sm:h-20 bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-full mb-4 sm:mb-0 sm:mr-6 flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xl sm:text-2xl">
                  M
                </span>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-white">
                  MANUEL S. ENVERGA UNIVERSITY
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  FOUNDATION-CANDELARIA, INC.
                </p>
              </div>
            </div>

            <div className="bg-slate-700/50 rounded-xl p-3 sm:p-4 mb-4 sm:mb-6 border border-slate-600 flex items-start gap-3 sm:gap-4">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                <Users className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
              </div>
              <div className="text-xs sm:text-sm">
                <p className="text-slate-300">
                  You are about to join the{" "}
                  <span className="font-semibold text-white">
                    {selectedServiceName}
                  </span>{" "}
                  queue in {selectedDepartmentName}.
                </p>
                <p className="text-slate-400 mt-1">
                  Your exact position will be shown on the ticket.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <button
                onClick={() => handleGenerateTicket("print")}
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
                onClick={() => handleGenerateTicket("mobile")}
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
                      Scan QR to generate ticket
                    </p>
                  </div>
                  {isGenerating && <Zap className="w-5 h-5 animate-spin" />}
                </div>
              </button>
            </div>

            <p className="text-center text-slate-400 text-xs sm:text-sm mt-6 sm:mt-8">
              Mobile ticket will be generated after scanning the QR code.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ==================== STEP 2: SELECT SERVICE ====================
  if (step === 2) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 sm:p-6">
        <Toaster position="top-center" />
        <div className="max-w-4xl mx-auto">
          {/* header */}
          <div className="bg-gradient-to-r from-amber-600 to-amber-700 text-white px-4 sm:px-8 py-4 sm:py-6 rounded-t-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 shadow-xl">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold">
                Select a Service
              </h1>
              <p className="text-amber-100 text-xs sm:text-sm mt-1">
                Choose from available services
              </p>
            </div>
            <button
              onClick={handleBack}
              className="bg-white text-amber-600 px-4 sm:px-6 py-2 rounded-lg font-bold hover:bg-amber-50 transition-colors flex items-center gap-2 touch-manipulation text-sm sm:text-base"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          </div>

          <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-4 sm:p-8 border border-slate-700">
            {/* logo */}
            <div className="flex flex-col sm:flex-row items-center justify-center mb-6 sm:mb-8 pb-6 sm:pb-8 border-b border-slate-700 text-center sm:text-left">
              <div className="w-16 sm:w-20 h-16 sm:h-20 bg-gradient-to-br from-amber-600 to-amber-700 rounded-full mb-4 sm:mb-0 sm:mr-6 flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xl sm:text-2xl">
                  M
                </span>
              </div>
              <div>
                <h2 className="text-base sm:text-xl font-bold text-white">
                  MANUEL S. ENVERGA UNIVERSITY
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  FOUNDATION-CANDELARIA, INC.
                </p>
              </div>
            </div>

            <div className="mb-6 sm:mb-8">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Department
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-white">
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
                    className="w-full group relative overflow-hidden bg-gradient-to-r from-amber-600 to-amber-700 text-white py-4 sm:py-5 px-4 sm:px-8 rounded-xl font-bold text-base sm:text-lg hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-between touch-manipulation"
                  >
                    <span className="text-left">{service.Name}</span>
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform flex-shrink-0" />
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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 sm:p-6">
      <Toaster position="top-center" />
      <div className="max-w-6xl mx-auto">
        {/* header */}
        <div className="bg-gradient-to-r from-cyan-600 to-cyan-700 text-white px-4 sm:px-8 py-4 sm:py-6 rounded-t-2xl shadow-xl">
          <h1 className="text-2xl sm:text-3xl font-bold">
            Queue Management System
          </h1>
          <p className="text-cyan-100 text-xs sm:text-sm mt-1">
            Select a department to get started
          </p>
        </div>

        <div className="bg-slate-800 rounded-b-2xl shadow-2xl p-4 sm:p-12 border border-slate-700">
          {/* logo */}
          <div className="flex flex-col sm:flex-row items-center justify-center mb-8 sm:mb-12 pb-8 sm:pb-12 border-b border-slate-700 text-center sm:text-left">
            <div className="w-20 sm:w-24 h-20 sm:h-24 bg-gradient-to-br from-cyan-600 to-cyan-700 rounded-full mb-4 sm:mb-0 sm:mr-8 flex items-center justify-center shadow-xl">
              <span className="text-white font-bold text-3xl sm:text-4xl">
                M
              </span>
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                MANUEL S. ENVERGA UNIVERSITY
              </h2>
              <p className="text-base sm:text-lg text-slate-300 mt-1 sm:mt-2">
                FOUNDATION-CANDELARIA, INC.
              </p>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Quezon, Philippines
              </p>
            </div>
          </div>

          {/* departments */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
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
                  className="group relative overflow-hidden bg-gradient-to-br from-cyan-600 to-cyan-700 text-white py-8 sm:py-12 px-4 sm:px-6 rounded-2xl font-bold text-base sm:text-lg hover:shadow-2xl hover:scale-105 transition-all duration-300 uppercase tracking-wider touch-manipulation"
                >
                  <div className="absolute inset-0 bg-white/0 group-hover:bg-white/10 transition-colors" />
                  <span className="relative z-10">{dept.name}</span>
                </button>
              ))
            )}
          </div>

          {/* footer */}
          <div className="text-center text-slate-400 text-xs sm:text-sm space-y-2 pt-6 sm:pt-8 border-t border-slate-700 px-4">
            <p>
              Welcome to the Manuel S. Enverga University Foundation - Candelaria
              Inc. Queuing System.
            </p>
            <p>We are committed to providing efficient and courteous service.</p>
            <p className="text-xs text-slate-500 mt-3 sm:mt-4">
              © 2025 Manuel S. Enverga University Foundation - Candelaria Inc. All
              Rights Reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
