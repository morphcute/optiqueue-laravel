// src/app/display/users-ticket/GenerateTicketClient.tsx
"use client";

import { useState, useEffect, useMemo } from "react";
import toast, { Toaster } from "react-hot-toast";
import { Department, Service, TicketData } from "@/types/ticket-page";
import { formatManilaTime, formatManilaDateTime } from "@/utils/time";
import type { LoginSettings } from "@/types/login-settings";
import Step1DepartmentSelection from "@/components/steps/Step1DepartmentSelection";
import Step2ServiceSelection from "@/components/steps/Step2ServiceSelection";
import Step3MethodSelection from "@/components/steps/Step3MethodSelection";
import Step4PrintTicket from "@/components/steps/Step4PrintTicket";
import Step5MobileTicket from "@/components/steps/Step5MobileTicket";

export default function GenerateTicketClient() {
  const [step, setStep] = useState(1);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<number | null>(null);
  const [selectedDepartmentName, setSelectedDepartmentName] = useState("");
  const [selectedService, setSelectedService] = useState<number | null>(null);
  const [selectedServiceName, setSelectedServiceName] = useState("");
  const [ticketData, setTicketData] = useState<TicketData | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [loadingServices, setLoadingServices] = useState(false);
  const [qrScanned, setQrScanned] = useState(false);
  const [tempToken, setTempToken] = useState<string>("");
  const [currentTime, setCurrentTime] = useState<string>("");
  const [currentDateTime, setCurrentDateTime] = useState<string>("");
  const [isMounted, setIsMounted] = useState(false);
  const [branding, setBranding] = useState<LoginSettings | null>(null);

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
    setQrScanned(false);
    setTempToken("");
  };

  // After print dialog closes, go back to step 1
  useEffect(() => {
    const onAfterPrint = () => resetFlow();
    window.addEventListener("afterprint", onAfterPrint);
    return () => window.removeEventListener("afterprint", onAfterPrint);
  }, []);

  // Poll for QR scan status
  useEffect(() => {
    if (step !== 5 || !tempToken) return;

    let pollInterval: NodeJS.Timeout;
    let isPolling = true;

    const checkQRScanStatus = async () => {
      if (!isPolling) return;
      try {
        // ✅ Use relative path
        const response = await fetch(
          `/api/qr-scan/check?token=${encodeURIComponent(tempToken)}`
        );
        const data = await response.json();

        if (data.scanned) {
          isPolling = false;
          clearInterval(pollInterval);
          setQrScanned(true);
          setTimeout(() => {
            window.location.replace("/display/users-ticket");
          }, 5000);
        }
      } catch (error) {
        console.error("Error checking QR scan status:", error);
      }
    };

    checkQRScanStatus();
    pollInterval = setInterval(checkQRScanStatus, 2000);

    return () => {
      isPolling = false;
      clearInterval(pollInterval);
    };
  }, [step, tempToken]);

  // Load departments on mount
  useEffect(() => {
    const loadDepartments = async () => {
      try {
        // ✅ Use relative path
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

  useEffect(() => {
    const loadBranding = async () => {
      try {
        const res = await fetch("/api/settings/login");
        if (!res.ok) return;
        const data = (await res.json()) as LoginSettings;
        setBranding(data);
      } catch {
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
      // ✅ Use relative path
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

    setIsGenerating(true);

    try {
      // ✅ Use relative path
      const res = await fetch("/api/queue/generate-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceid: selectedService }),
      });

      const data = await res.json();

      if (data.status !== "success") {
        console.error("API Error:", data);
        toast.error(data.message || "Failed to generate ticket");
        return;
      }

      const waitingAhead = Math.max(0, data.waiting - 1);
      const newTicket: TicketData = {
        ticketNumber: data.ticketNumber,
        waiting: waitingAhead,
        token: data.token,
        queueId: data.queueId,
        position: data.waiting,
        preferredPrefix: selectedServiceObj?.Prefix ?? "",
      };

      setTicketData(newTicket);

      if (method === "print") {
        setStep(4);
        toast.success("✅ Ticket generated successfully!");
      } else {
        setTempToken(data.token);
        try {
          // ✅ Use relative path
          await fetch("/api/qr-scan/create", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: data.token }),
          });
        } catch (error) {
          console.error("Failed to create QR scan record:", error);
        }
        setStep(5);
        toast.success("✅ QR Code ready! Scan to open your ticket.");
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

  // ✅ Generate ticket URL with proper base URL
  const ticketUrl = useMemo(() => {
    if (!tempToken) return "";
    // Use window.location.origin for client-side to get current domain
    const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
    return `${baseUrl}/ticket?token=${encodeURIComponent(tempToken)}`;
  }, [tempToken]);

  return (
    <>
      <Toaster position="top-center" />
      
      {step === 1 && (
        <Step1DepartmentSelection
          departments={departments}
          loading={loadingDepartments}
          onSelectDepartment={handleDepartmentSelect}
          branding={branding ?? undefined}
        />
      )}

      {step === 2 && (
        <Step2ServiceSelection
          services={services}
          loading={loadingServices}
          departmentName={selectedDepartmentName}
          onSelectService={handleServiceSelect}
          onBack={handleBack}
          branding={branding ?? undefined}
        />
      )}

      {step === 3 && (
        <Step3MethodSelection
          departmentName={selectedDepartmentName}
          serviceName={selectedServiceName}
          isGenerating={isGenerating}
          onSelectMethod={handleGenerateTicket}
          onBack={handleBack}
          branding={branding ?? undefined}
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
          branding={branding ?? undefined}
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
          branding={branding ?? undefined}
        />
      )}
    </>
  );
}
