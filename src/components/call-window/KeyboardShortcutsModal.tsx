// components/call-window/KeyboardShortcutsModal.tsx
import { Keyboard, X, Sparkles } from "lucide-react";

type KeyboardShortcutsModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export function KeyboardShortcutsModal({ isOpen, onClose }: KeyboardShortcutsModalProps) {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'Space / Enter', action: 'Call Next Ticket' },
    { key: 'R', action: 'Call Again' },
    { key: 'T', action: 'Transfer Ticket' },
    { key: 'Ctrl + S', action: 'Toggle Statistics' },
    { key: 'Esc', action: 'Close Modals' },
    { key: '?', action: 'Show This Help' },
  ];

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-300">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Keyboard className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            Keyboard Shortcuts
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        
        <div className="space-y-3">
          {shortcuts.map(({ key, action }) => (
            <div key={key} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors">
              <kbd className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded font-mono text-sm font-bold shadow-sm">
                {key}
              </kbd>
              <span className="text-slate-700 dark:text-slate-300 text-sm font-medium">{action}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700/50 rounded-lg">
          <p className="text-xs text-blue-700 dark:text-blue-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            <span>Tip: Hover over buttons to see their keyboard shortcuts!</span>
          </p>
        </div>
      </div>
    </div>
  );
}