// components/steps/Step4PrintTicket.tsx
import { Printer, ChevronLeft, Clock, Users } from "lucide-react";
import { TicketData } from "@/types/ticket-page";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface Step4Props {
  ticketData: TicketData;
  departmentName: string;
  serviceName: string;
  currentTime: string;
  currentDateTime: string;
  isMounted: boolean;
  onPrint: () => void;
  onReset: () => void;
}

export default function Step4PrintTicket({
  ticketData,
  departmentName,
  serviceName,
  currentTime,
  currentDateTime,
  isMounted,
  onPrint,
  onReset,
}: Step4Props) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 light:from-slate-50 light:via-slate-100 light:to-slate-200 p-4 sm:p-6 lg:p-8 flex items-center justify-center">
      <div className="w-full max-w-4xl mx-auto">
        <div className="bg-gradient-to-r from-red-800 to-red-900 text-white px-6 sm:px-8 lg:px-10 py-4 sm:py-5 lg:py-6 rounded-t-2xl lg:rounded-t-3xl flex flex-col sm:flex-row justify-between items-center gap-4 shadow-2xl relative">
          {/* Theme Toggle - Top Right */}
          <div className="absolute top-4 right-4 sm:relative sm:top-0 sm:right-0 sm:order-3">
            <ThemeToggle />
          </div>
          
          <div className="text-center sm:text-left flex-1 pr-12 sm:pr-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold">Ticket Ready!</h1>
            <p className="text-red-100 text-xs sm:text-sm mt-1">
              Your ticket is ready to print
            </p>
          </div>
          
          <button
            onClick={onReset}
            className="bg-white text-red-800 px-6 sm:px-8 py-2.5 sm:py-3 rounded-lg font-bold hover:bg-red-50 transition-colors flex items-center gap-2 touch-manipulation text-base sm:text-lg sm:order-2"
          >
            <ChevronLeft className="w-5 h-5" />
            New Ticket
          </button>
        </div>

        <div className="bg-slate-800 dark:bg-slate-900 light:bg-white rounded-b-2xl lg:rounded-b-3xl shadow-2xl px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 border border-slate-700 dark:border-slate-800 light:border-slate-200 flex flex-col items-center">
          {/* University Banner */}
          <div className="flex items-center justify-center mb-4 sm:mb-6 lg:mb-8 pb-4 sm:pb-6 lg:pb-8 border-b border-slate-700 dark:border-slate-600 light:border-slate-300 w-full max-w-2xl">
            <img 
              src="/assets/img/enverga-banner.png" 
              alt="Manuel S. Enverga University Foundation - Candelaria Inc."
              className="w-full h-auto"
            />
          </div>

          <div className="bg-slate-700/50 dark:bg-slate-800/50 light:bg-slate-100 rounded-xl lg:rounded-2xl p-4 sm:p-5 lg:p-6 mb-4 sm:mb-6 lg:mb-8 border border-slate-600 dark:border-slate-700 light:border-slate-300 w-full max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 mb-4 sm:mb-5 lg:mb-6 text-center">
              <div>
                <p className="text-xs sm:text-sm font-semibold text-slate-400 dark:text-slate-500 light:text-slate-600 uppercase tracking-wider mb-2">
                  Department
                </p>
                <p className="text-base sm:text-lg lg:text-xl font-bold text-white dark:text-slate-100 light:text-slate-900">
                  {departmentName}
                </p>
              </div>
              <div>
                <p className="text-xs sm:text-sm font-semibold text-slate-400 dark:text-slate-500 light:text-slate-600 uppercase tracking-wider mb-2">
                  Service
                </p>
                <p className="text-base sm:text-lg lg:text-xl font-bold text-white dark:text-slate-100 light:text-slate-900">
                  {serviceName}
                </p>
              </div>
            </div>

            <div className="bg-red-900/30 dark:bg-red-900/40 light:bg-red-100 border border-red-500/50 dark:border-red-500/60 light:border-red-300 rounded-xl lg:rounded-2xl p-4 sm:p-5 lg:p-6 mb-4 sm:mb-5 lg:mb-6 text-center">
              <p className="text-xs sm:text-sm font-semibold text-red-300 dark:text-red-400 light:text-red-700 uppercase tracking-wider mb-3">
                Your Ticket Number
              </p>
              <p className="text-3xl sm:text-4xl lg:text-5xl font-black text-red-300 dark:text-red-400 light:text-red-800 font-mono tracking-wider">
                {ticketData.preferredPrefix}
                {ticketData.ticketNumber}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-5 text-xs sm:text-sm text-center">
              <div className="flex flex-col items-center gap-3 text-slate-300 dark:text-slate-400 light:text-slate-700">
                <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-red-400 dark:text-red-500 light:text-red-600" />
                <span className="font-medium">{isMounted ? currentTime : "Loading..."}</span>
              </div>
              <div className="flex flex-col items-center gap-3 text-slate-300 dark:text-slate-400 light:text-slate-700">
                <Users className="w-5 h-5 sm:w-6 sm:h-6 text-red-400 dark:text-red-500 light:text-red-600" />
                <span className="font-medium">{ticketData.waiting} ahead</span>
              </div>
            </div>
          </div>

          <button
            onClick={onPrint}
            className="w-full max-w-xl bg-gradient-to-r from-red-800 to-red-900 hover:from-red-700 hover:to-red-800 text-white py-5 sm:py-6 lg:py-7 rounded-xl lg:rounded-2xl font-bold text-xl sm:text-2xl lg:text-3xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-200 flex items-center justify-center gap-3 sm:gap-4 touch-manipulation mb-6"
          >
            <Printer className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8" />
            Print Ticket
          </button>

          <p className="text-center text-slate-400 dark:text-slate-500 light:text-slate-600 text-xs sm:text-sm mb-4">
            After the print dialog closes, the kiosk will return to the start.
          </p>

          {/* Footer */}
          <div className="text-center text-slate-400 dark:text-slate-500 light:text-slate-600 text-xs space-y-1 pt-4 border-t border-slate-700 dark:border-slate-600 light:border-slate-300 px-4 w-full max-w-2xl">
            <div className="mb-2">
              <p className="text-slate-500 text-xs mb-1">Developed by:</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2">
                <p className="text-red-400 dark:text-red-500 light:text-red-600 font-medium">Kim Lester Lubi Evangelista</p>
                <span className="hidden sm:inline">•</span>
                <p className="text-red-400 dark:text-red-500 light:text-red-600 font-medium">Ronnel Maala</p>
              </div>
            </div>
            <p className="text-xs">
              © 2026 Manuel S. Enverga University Foundation - Candelaria Inc. All Rights Reserved.
            </p>
          </div>
        </div>
      </div>

      <div
        id="printable-ticket"
        className="hidden print:block print:bg-white print:text-black"
      >
        <div className="ticket-wrapper">
          <div style={{ textAlign: "center", marginBottom: "4mm" }}>
            <div
              style={{
                width: "12mm",
                height: "12mm",
                borderRadius: "9999px",
                backgroundColor: "#7f1d1d",
                margin: "0 auto 2mm",
              }}
            />
            <div style={{ fontSize: "10px", fontWeight: 700 }}>
              MANUEL S. ENVERGA UNIVERSITY FOUNDATION
            </div>
            <div style={{ fontSize: "8px" }}>CANDELARIA INC.</div>
          </div>

          <div
            style={{
              borderTop: "1px dashed #000",
              borderBottom: "1px dashed #000",
              padding: "4mm 0",
              marginBottom: "4mm",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "8px", marginBottom: "2mm" }}>
              Ticket Number
            </div>
            <div
              style={{
                fontSize: "22px",
                fontWeight: 700,
                lineHeight: 1.1,
                marginBottom: "2mm",
              }}
            >
              {ticketData.preferredPrefix}
              {ticketData.ticketNumber}
            </div>
            <div style={{ fontSize: "8px" }}>
              {isMounted ? currentDateTime : ""}
            </div>
          </div>

          <div style={{ fontSize: "8px", marginBottom: "2mm" }}>
  Dept: <span style={{ fontWeight: 600 }}>{departmentName}</span>
</div>
<div style={{ fontSize: "8px", marginBottom: "2mm" }}>
  Service: <span style={{ fontWeight: 600 }}>{serviceName}</span>
</div>
<div style={{ fontSize: "8px", marginBottom: "2mm" }}>
  Waiting ahead:{" "}
  <span style={{ fontWeight: 600 }}>{ticketData.waiting}</span>
</div>
<div style={{ fontSize: "8px", marginBottom: "3mm" }}>
  Position in queue:{" "}
  <span style={{ fontWeight: 600 }}>#{ticketData.position}</span>
</div>

{/* Visit Link */}
<div 
  style={{ 
    borderTop: "1px dashed #000", 
    paddingTop: "3mm",
    marginTop: "3mm",
    fontSize: "7px",
    textAlign: "center"
  }}
>
  <div style={{ marginBottom: "1mm", fontWeight: 600 }}>
    Track your queue online:
  </div>
  <div style={{ fontSize: "8px", fontWeight: 700 }}>
    optiqueue.online/public-queue
  </div>
</div>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          html,
          body {
            margin: 0;
            padding: 0;
            background: #ffffff !important;
          }
          body * {
            visibility: hidden;
          }
          #printable-ticket,
          #printable-ticket * {
            visibility: visible;
          }
          #printable-ticket {
            position: fixed;
            inset: 0;
            display: flex;
            align-items: flex-start;
            justify-content: center;
            padding-top: 4mm;
          }
          #printable-ticket .ticket-wrapper {
            width: 58mm;
            margin: 0 auto;
            padding: 6mm 4mm;
            font-family: system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
            font-size: 9px;
          }
        }
      `}</style>
    </div>
  );
}