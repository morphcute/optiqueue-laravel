// components/call-window/FloatingActionButtons.tsx
import { Volume2, VolumeX, Keyboard, TrendingUp } from "lucide-react";

type FloatingActionButtonsProps = {
  soundEnabled: boolean;
  showStats: boolean;
  onToggleSound: () => void;
  onShowShortcuts: () => void;
  onToggleStats: () => void;
};

export function FloatingActionButtons({
  soundEnabled,
  showStats,
  onToggleSound,
  onShowShortcuts,
  onToggleStats,
}: FloatingActionButtonsProps) {
  return (
    <div className="fixed bottom-6 right-6 flex flex-col gap-3 z-40">
      <button
        onClick={onToggleSound}
        className="group p-4 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-full shadow-lg hover:scale-110 transition-all duration-300"
        aria-label="Toggle sound"
        title={soundEnabled ? "Mute sounds" : "Enable sounds"}
      >
        {soundEnabled ? (
          <Volume2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
        ) : (
          <VolumeX className="w-6 h-6 text-slate-400" />
        )}
      </button>
      
      <button
        onClick={onShowShortcuts}
        className="group p-4 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-full shadow-lg hover:scale-110 transition-all duration-300"
        aria-label="Show keyboard shortcuts"
        title="Keyboard shortcuts (?)"
      >
        <Keyboard className="w-6 h-6 text-purple-600 dark:text-purple-400" />
      </button>

      <button
        onClick={onToggleStats}
        className={`group p-4 border-2 rounded-full shadow-lg hover:scale-110 transition-all duration-300 ${
          showStats
            ? 'bg-gradient-to-r from-blue-600 to-purple-600 border-blue-500 text-white'
            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
        }`}
        aria-label="Toggle statistics"
        title="Toggle statistics (Ctrl+S)"
      >
        <TrendingUp className={`w-6 h-6 ${showStats ? 'text-white' : 'text-blue-600 dark:text-blue-400'}`} />
      </button>
    </div>
  );
}