// components/steps/Step4PrintTicket.tsx
import { Printer, ChevronLeft, Clock, Users } from "lucide-react";
import { TicketData } from "@/types/ticket-page";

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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 sm:p-6 flex items-center justify-center">
      <div className="w-full max-w-3xl">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 sm:px-8 py-4 sm:py-5 rounded-t-2xl flex flex-col sm:flex-row justify-between items-center gap-3 shadow-xl">
          <div className="text-center sm:text-left">
            <h1 className="text-xl sm:text-2xl font-bold">Ticket Ready!</h1>
            <p className="text-blue-100 text-xs sm:text-sm mt-1">
              Your ticket is ready to print
            </p>
          </div>
          <button
            onClick={onReset}
            className="bg-white text-blue-600 px-4 sm:px-6 py-2 rounded-lg font-bold hover:bg-blue-50 transition-colors flex items-center gap-2 touch-manipulation text-sm sm:text-base"
          >
            <ChevronLeft className="w-4 h-4" />
            New Ticket
          </button>
        </div>

        <div className="bg-slate-800 rounded-b-2xl shadow-2xl px-4 sm:px-8 py-6 sm:py-8 border border-slate-700 flex flex-col items-center">
          <div className="flex items-center justify-center mb-6 sm:mb-8 pb-6 sm:pb-8 border-b border-slate-700 w-full max-w-xl">
            <div className="w-16 sm:w-20 h-16 sm:h-20 bg-gradient-to-br from-blue-600 to-blue-700 rounded-full mr-4 sm:mr-6 flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-xl sm:text-2xl">M</span>
            </div>
            <div className="text-left">
              <h2 className="text-base sm:text-xl font-bold text-white">
                MANUEL S. ENVERGA UNIVERSITY
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                FOUNDATION-CANDELARIA, INC.
              </p>
            </div>
          </div>

          <div className="bg-slate-700/50 rounded-xl p-4 sm:p-6 mb-6 sm:mb-8 border border-slate-600 w-full max-w-xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6 text-center">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Department
                </p>
                <p className="text-base sm:text-lg font-bold text-white">
                  {departmentName}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Service
                </p>
                <p className="text-base sm:text-lg font-bold text-white">
                  {serviceName}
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
            onClick={onPrint}
            className="w-full max-w-md bg-gradient-to-r from-blue-600 to-blue-700 text-white py-4 sm:py-5 rounded-xl font-bold text-lg sm:text-xl hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-center gap-3 touch-manipulation"
          >
            <Printer className="w-5 h-5 sm:w-6 sm:h-6" />
            Print Ticket
          </button>

          <p className="text-center text-slate-400 text-xs sm:text-sm mt-4">
            After the print dialog closes, the kiosk will return to the start.
          </p>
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
                backgroundColor: "#2563eb",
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
          <div style={{ fontSize: "8px" }}>
            Position in queue:{" "}
            <span style={{ fontWeight: 600 }}>#{ticketData.position}</span>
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