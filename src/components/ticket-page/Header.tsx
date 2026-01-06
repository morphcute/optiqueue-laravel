// components/Header.tsx
import { ChevronLeft } from "lucide-react";

interface HeaderProps {
  title: string;
  subtitle: string;
  gradientFrom: string;
  gradientTo: string;
  showBackButton?: boolean;
  onBack?: () => void;
  backButtonColor?: string;
  actionButton?: React.ReactNode;
}

export default function Header({
  title,
  subtitle,
  gradientFrom,
  gradientTo,
  showBackButton = false,
  onBack,
  backButtonColor = "blue",
  actionButton,
}: HeaderProps) {
  return (
    <div
      className={`bg-gradient-to-r from-${gradientFrom}-600 to-${gradientTo}-700 text-white px-4 sm:px-8 py-4 sm:py-6 rounded-t-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 shadow-xl`}
    >
      <div>
        <h1 className="text-xl sm:text-2xl font-bold">{title}</h1>
        <p className={`text-${gradientFrom}-100 text-xs sm:text-sm mt-1`}>
          {subtitle}
        </p>
      </div>
      {showBackButton && onBack && (
        <button
          onClick={onBack}
          className={`bg-white text-${backButtonColor}-600 px-4 sm:px-6 py-2 rounded-lg font-bold hover:bg-${backButtonColor}-50 transition-colors flex items-center gap-2 touch-manipulation text-sm sm:text-base`}
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
      )}
      {actionButton}
    </div>
  );
}