// components/call-window/ActionButtons.tsx
import { Phone, RefreshCw, ArrowRightLeft } from "lucide-react";

interface ActionButtonsProps {
  onCallNext: () => void;
  onCallAgain: () => void;
  onTransfer: () => void;
  isCallAgainDisabled?: boolean;
  isTransferDisabled?: boolean;
  isCallNextDisabled?: boolean;
}

export function ActionButtons({
  onCallNext,
  onCallAgain,
  onTransfer,
  isCallAgainDisabled = false,
  isTransferDisabled = false,
  isCallNextDisabled = false,
}: ActionButtonsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Call Next Button */}
      <button
        onClick={onCallNext}
        disabled={isCallNextDisabled}
        className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-4 font-bold text-white shadow-lg transition-all duration-300 hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700" />
        <div className="relative flex items-center justify-center gap-2">
          <Phone className="w-5 h-5" />
          <span className="text-lg">Call Next</span>
        </div>
        {isCallNextDisabled && (
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-[1px]" />
        )}
      </button>

      {/* Call Again Button */}
      <button
        onClick={onCallAgain}
        disabled={isCallAgainDisabled}
        className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 font-bold text-white shadow-lg transition-all duration-300 hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700" />
        <div className="relative flex items-center justify-center gap-2">
          <RefreshCw className="w-5 h-5" />
          <span className="text-lg">Call Again</span>
        </div>
        {isCallAgainDisabled && (
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-[1px]" />
        )}
      </button>

      {/* Transfer Button */}
      <button
        onClick={onTransfer}
        disabled={isTransferDisabled}
        className="group relative overflow-hidden rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-4 font-bold text-white shadow-lg transition-all duration-300 hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-700" />
        <div className="relative flex items-center justify-center gap-2">
          <ArrowRightLeft className="w-5 h-5" />
          <span className="text-lg">Transfer</span>
        </div>
        {isTransferDisabled && (
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-[1px]" />
        )}
      </button>
    </div>
  );
}