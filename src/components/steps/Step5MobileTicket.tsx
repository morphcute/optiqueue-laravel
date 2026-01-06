// components/steps/Step5MobileTicket.tsx
import QRCode from "react-qr-code";
import { Smartphone, Check, Zap } from "lucide-react";
import { TicketData } from "@/types/ticket-page";

interface Step5Props {
  ticketData: TicketData | null;
  departmentName: string;
  serviceName: string;
  ticketUrl: string;
  qrScanned: boolean;
  onReset: () => void;
}

export default function Step5MobileTicket({
  ticketData,
  departmentName,
  serviceName,
  ticketUrl,
  qrScanned,
  onReset,
}: Step5Props) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 sm:p-6">
      <div className="max-w-2xl mx-auto">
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
          <div className="flex flex-col sm:flex-row items-center justify-center mb-6 sm:mb-8 pb-6 sm:pb-8 border-b border-slate-700 text-center sm:text-left">
            <div className="w-16 sm:w-20 h-16 sm:h-20 bg-gradient-to-br from-purple-600 to-purple-700 rounded-full mb-4 sm:mb-0 sm:mr-6 flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-xl sm:text-2xl">M</span>
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                MANUEL S. ENVERGA UNIVERSITY FOUNDATION
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                CANDELARIA, INC.
              </p>
            </div>
          </div>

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
                  Scan the QR code with your phone. Your ticket will be opened
                  automatically after scanning.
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

          {!qrScanned && (
            <>
              <div className="text-center mb-6 sm:mb-8">
                <p className="text-xs sm:text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3 sm:mb-4">
                  Service
                </p>
                <p className="text-xl sm:text-2xl font-bold text-white mb-4 sm:mb-6 px-4">
                  {serviceName}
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
                    Scan the QR code to open your ticket instantly.
                  </p>
                </div>
              </div>

              <button
                onClick={onReset}
                className="w-full bg-gradient-to-r from-purple-600 to-purple-700 text-white py-3 sm:py-4 rounded-xl font-bold text-base sm:text-lg hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2 touch-manipulation"
              >
                <Check className="w-5 h-5" />
                Cancel & Start Over
              </button>
            </>
          )}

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
                  <p className="text-xs sm:text-sm text-slate-400 mb-1">Ahead</p>
                  <p className="text-lg sm:text-2xl font-bold text-green-400">
                    {ticketData.waiting}
                  </p>
                </div>
              </div>
              <div className="text-center mt-4 pt-4 border-t border-slate-700">
                <p className="text-xs text-slate-400">Department</p>
                <p className="text-sm font-semibold text-white mt-1">
                  {departmentName}
                </p>
                <p className="text-xs text-slate-400 mt-2">Service</p>
                <p className="text-sm font-semibold text-white mt-1">
                  {serviceName}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}