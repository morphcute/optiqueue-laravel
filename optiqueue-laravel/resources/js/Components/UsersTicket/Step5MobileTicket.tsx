import { QRCodeSVG as QRCode } from 'qrcode.react';
import { Smartphone, Check, Zap } from 'lucide-react';

interface TicketData {
    ticketNumber: string;
    waiting: number;
    token: string;
    queueId: number;
    position: number;
    preferredPrefix: string;
}

interface Step5Props {
    ticketData: TicketData | null;
    departmentName: string;
    serviceName: string;
    ticketUrl: string;
    qrScanned: boolean;
    onReset: () => void;
    branding?: {
        bannerUrl?: string | null;
        logoUrl?: string | null;
        footerText?: string | null;
    };
}

export default function Step5MobileTicket({
    ticketData,
    departmentName,
    serviceName,
    ticketUrl,
    qrScanned,
    onReset,
    branding,
}: Step5Props) {
    const bannerSrc =
        branding?.bannerUrl?.trim() ||
        branding?.logoUrl?.trim() ||
        '/assets/img/enverga-banner.png';
    const footerText =
        branding?.footerText ||
        '© 2026 Manuel S. Enverga University Foundation - Candelaria Inc. All Rights Reserved.';

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-200 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-2 md:p-3 lg:p-6 flex items-center justify-center overflow-y-auto">
            <div className="w-full max-w-2xl lg:max-w-3xl xl:max-w-4xl mx-auto py-2">
                {/* Header - More Compact */}
                <div className="bg-gradient-to-r from-red-600 to-red-700 text-white px-4 md:px-5 lg:px-8 py-2.5 md:py-3 lg:py-5 rounded-t-xl lg:rounded-t-2xl shadow-2xl relative">
                    <h1 className="text-base md:text-lg lg:text-2xl xl:text-3xl font-bold pr-10">
                        {!qrScanned ? "Scan to Get Your Ticket" : "Ticket Generated!"}
                    </h1>
                    <p className="text-red-100 text-[10px] md:text-xs lg:text-sm mt-0.5">
                        {!qrScanned
                            ? "Use your phone camera to open your ticket"
                            : "Your ticket has been created"}
                    </p>
                </div>

                <div className="bg-white dark:bg-slate-800 rounded-b-xl lg:rounded-b-2xl shadow-2xl p-2.5 md:p-3 lg:p-6 border border-slate-200 dark:border-slate-700">
                    {/* University Banner - Much Smaller */}
                    <div className="flex items-center justify-center mb-2 md:mb-3 lg:mb-5 pb-2 md:pb-3 lg:pb-5 border-b border-slate-300 dark:border-slate-700">
                        <img 
                            src={bannerSrc}
                            alt="Manuel S. Enverga University Foundation - Candelaria Inc."
                            className="w-full max-w-[280px] md:max-w-sm lg:max-w-xl h-auto"
                            onError={(e) => {
                                (e.target as HTMLImageElement).src = '/assets/img/enverga-banner.png';
                            }}
                        />
                    </div>

                    {/* Status Section - Ultra Compact */}
                    <div className="flex flex-col items-center gap-1.5 md:gap-2 mb-2 md:mb-3 lg:mb-5">
                        {!qrScanned ? (
                            <>
                                <div className="w-8 h-8 md:w-10 md:h-10 lg:w-14 lg:h-14 rounded-full bg-emerald-200 dark:bg-emerald-500/30 flex items-center justify-center animate-pulse">
                                    <Smartphone className="w-4 h-4 md:w-5 md:h-5 lg:w-7 lg:h-7 text-emerald-600 dark:text-emerald-500" />
                                </div>
                                <p className="text-sm md:text-base lg:text-xl font-semibold text-slate-900 dark:text-white">
                                    Waiting for QR scan...
                                </p>
                                <p className="text-[10px] md:text-xs lg:text-sm text-slate-600 dark:text-slate-400 text-center max-w-md px-2">
                                    Scan the QR code with your phone. Your ticket will open automatically.
                                </p>
                            </>
                        ) : (
                            <>
                                <div className="w-8 h-8 md:w-10 md:h-10 lg:w-14 lg:h-14 rounded-full bg-green-200 dark:bg-green-500/40 flex items-center justify-center animate-bounce">
                                    <Check className="w-4 h-4 md:w-5 md:h-5 lg:w-7 lg:h-7 text-green-600 dark:text-green-500" />
                                </div>
                                <p className="text-sm md:text-base lg:text-xl font-semibold text-green-600 dark:text-green-500">
                                    QR Code Scanned Successfully! ✓
                                </p>
                                <p className="text-[10px] md:text-xs lg:text-sm text-slate-700 dark:text-slate-400 text-center max-w-md px-2">
                                    Ticket generated! Returning to start in 5 seconds...
                                </p>
                            </>
                        )}
                    </div>

                    {!qrScanned && (
                        <>
                            {/* Service Name - Minimal Spacing */}
                            <div className="text-center mb-2 md:mb-3 lg:mb-5">
                                <p className="text-[10px] md:text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
                                    Service
                                </p>
                                <p className="text-base md:text-lg lg:text-2xl font-bold text-slate-900 dark:text-white mb-2 md:mb-3 px-2">
                                    {serviceName}
                                </p>

                                {/* QR Code Section - Smaller */}
                                <div className="flex flex-col items-center my-2 md:my-3">
                                    <div className="bg-white p-2 md:p-2.5 lg:p-4 inline-block border-3 md:border-4 border-red-400 dark:border-red-600 rounded-lg lg:rounded-2xl shadow-2xl">
                                        <QRCode
                                            value={ticketUrl}
                                            size={120}
                                            className="w-[120px] h-[120px] md:w-[150px] md:h-[150px] lg:w-[180px] lg:h-[180px]"
                                            level="H"
                                        />
                                    </div>

                                    {/* Copy Button - Compact */}
                                    <div className="flex items-center justify-center gap-2 mt-2">
                                        <button
                                            onClick={() =>
                                                ticketUrl && navigator.clipboard.writeText(ticketUrl)
                                            }
                                            className="inline-flex items-center gap-1.5 px-3 md:px-4 py-2 md:py-2.5 rounded-full bg-slate-200 dark:bg-slate-800 text-[10px] md:text-xs lg:text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 touch-manipulation min-h-[40px]"
                                        >
                                            <Zap className="w-3.5 h-3.5 md:w-4 md:h-4" />
                                            Copy ticket link
                                        </button>
                                    </div>

                                    <p className="text-[10px] md:text-xs text-slate-600 dark:text-slate-400 mt-1.5 md:mt-2 px-2">
                                        Scan the QR code to open your ticket instantly.
                                    </p>
                                </div>
                            </div>

                            {/* Cancel Button - Compact */}
                            <button
                                onClick={onReset}
                                className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white py-3 md:py-3.5 lg:py-5 rounded-lg lg:rounded-xl font-bold text-sm md:text-base lg:text-xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-200 flex items-center justify-center gap-2 touch-manipulation mb-3 md:mb-4 min-h-[48px]"
                            >
                                <Check className="w-4 h-4 md:w-5 md:h-5" />
                                Cancel & Start Over
                            </button>
                        </>
                    )}

                    {/* Ticket Details - Compact */}
                    {qrScanned && ticketData && (
                        <div className="bg-red-100 dark:bg-red-900/30 border border-red-300 dark:border-red-500/40 rounded-lg p-2.5 md:p-3 lg:p-5 mb-2.5 md:mb-3">
                            <p className="text-[10px] md:text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 text-center">
                                Generated Ticket Details
                            </p>
                            <div className="grid grid-cols-3 gap-2 mb-2.5 md:mb-3">
                                <div className="text-center">
                                    <p className="text-[10px] md:text-xs text-slate-600 dark:text-slate-400 mb-0.5">
                                        Ticket #
                                    </p>
                                    <p className="text-sm md:text-base lg:text-xl font-bold text-green-600 dark:text-green-500">
                                        {ticketData.preferredPrefix}
                                        {ticketData.ticketNumber}
                                    </p>
                                </div>
                                <div className="text-center">
                                    <p className="text-[10px] md:text-xs text-slate-600 dark:text-slate-400 mb-0.5">
                                        Position
                                    </p>
                                    <p className="text-sm md:text-base lg:text-xl font-bold text-green-600 dark:text-green-500">
                                        #{ticketData.position}
                                    </p>
                                </div>
                                <div className="text-center">
                                    <p className="text-[10px] md:text-xs text-slate-600 dark:text-slate-400 mb-0.5">Ahead</p>
                                    <p className="text-sm md:text-base lg:text-xl font-bold text-green-600 dark:text-green-500">
                                        {ticketData.waiting}
                                    </p>
                                </div>
                            </div>
                            <div className="text-center mt-2 md:mt-3 pt-2 md:pt-3 border-t border-slate-300 dark:border-slate-600">
                                <p className="text-[10px] md:text-xs text-slate-600 dark:text-slate-400">Department</p>
                                <p className="text-xs md:text-sm lg:text-base font-semibold text-slate-900 dark:text-white mt-0.5 md:mt-1">
                                    {departmentName}
                                </p>
                                <p className="text-[10px] md:text-xs text-slate-600 dark:text-slate-400 mt-1.5 md:mt-2">Service</p>
                                <p className="text-xs md:text-sm lg:text-base font-semibold text-slate-900 dark:text-white mt-0.5 md:mt-1">
                                    {serviceName}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Footer - Ultra Compact */}
                    <div className="text-center text-slate-500 dark:text-slate-400 text-[10px] md:text-xs space-y-0.5 pt-2 md:pt-3 border-t border-slate-300 dark:border-slate-600 px-2">
                        <p className="text-[9px] md:text-[10px]">
                            {footerText}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}