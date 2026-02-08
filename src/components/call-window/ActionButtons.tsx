import { Phone, RefreshCw, ArrowRightLeft } from "lucide-react";
import { motion } from "framer-motion";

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
  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const buttonVariants = {
    hidden: { opacity: 0, scale: 0.9 },
    visible: { opacity: 1, scale: 1 },
    hover: { scale: 1.02, y: -2 },
    tap: { scale: 0.98, y: 0 },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6"
    >
      {/* Call Next Button - Large Primary Action */}
      <motion.button
        variants={buttonVariants}
        whileHover="hover"
        whileTap="tap"
        onClick={onCallNext}
        disabled={isCallNextDisabled}
        className="md:col-span-6 group relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 p-8 shadow-xl shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
      >
        <div className="absolute inset-0 bg-[url('/noise.png')] opacity-10" />
        <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/10 blur-3xl group-hover:bg-white/20 transition-colors" />
        
        <div className="relative flex flex-col items-center justify-center gap-3 text-white">
          <div className="p-4 rounded-2xl bg-white/20 backdrop-blur-sm group-hover:scale-110 transition-transform duration-300">
            <Phone className="w-8 h-8" />
          </div>
          <div className="text-center">
            <span className="block text-2xl font-black tracking-tight">Call Next</span>
            <span className="text-sm font-medium text-emerald-100 opacity-90">Call the next waiting ticket</span>
          </div>
        </div>
      </motion.button>

      {/* Secondary Actions Container */}
      <div className="md:col-span-6 grid grid-cols-2 gap-4 md:gap-6">
        {/* Call Again Button */}
        <motion.button
          variants={buttonVariants}
          whileHover="hover"
          whileTap="tap"
          onClick={onCallAgain}
          disabled={isCallAgainDisabled}
          className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 p-6 shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
        >
          <div className="absolute inset-0 bg-[url('/noise.png')] opacity-10" />
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl group-hover:bg-white/20 transition-colors" />
          
          <div className="relative flex flex-col items-center justify-center gap-3 text-white">
            <div className="p-3 rounded-xl bg-white/20 backdrop-blur-sm group-hover:rotate-180 transition-transform duration-500">
              <RefreshCw className="w-6 h-6" />
            </div>
            <div className="text-center">
              <span className="block text-lg font-bold">Recall</span>
              <span className="text-xs font-medium text-blue-100 opacity-80">Notify again</span>
            </div>
          </div>
        </motion.button>

        {/* Transfer Button */}
        <motion.button
          variants={buttonVariants}
          whileHover="hover"
          whileTap="tap"
          onClick={onTransfer}
          disabled={isTransferDisabled}
          className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-500 to-purple-600 p-6 shadow-lg shadow-violet-500/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
        >
          <div className="absolute inset-0 bg-[url('/noise.png')] opacity-10" />
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl group-hover:bg-white/20 transition-colors" />
          
          <div className="relative flex flex-col items-center justify-center gap-3 text-white">
            <div className="p-3 rounded-xl bg-white/20 backdrop-blur-sm group-hover:translate-x-1 transition-transform">
              <ArrowRightLeft className="w-6 h-6" />
            </div>
            <div className="text-center">
              <span className="block text-lg font-bold">Transfer</span>
              <span className="text-xs font-medium text-violet-100 opacity-80">Move ticket</span>
            </div>
          </div>
        </motion.button>
      </div>
    </motion.div>
  );
}
