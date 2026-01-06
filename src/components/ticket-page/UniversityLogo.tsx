// components/UniversityLogo.tsx
interface UniversityLogoProps {
  gradientFrom: string;
  gradientTo: string;
  size?: "sm" | "md" | "lg";
}

export default function UniversityLogo({
  gradientFrom,
  gradientTo,
  size = "md",
}: UniversityLogoProps) {
  const sizeClasses = {
    sm: "w-16 sm:w-20 h-16 sm:h-20 text-xl sm:text-2xl",
    md: "w-20 sm:w-24 h-20 sm:h-24 text-3xl sm:text-4xl",
    lg: "w-24 sm:w-28 h-24 sm:h-28 text-4xl sm:text-5xl",
  };

  const textSizes = {
    sm: "text-base sm:text-lg",
    md: "text-2xl sm:text-3xl",
    lg: "text-3xl sm:text-4xl",
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center mb-8 sm:mb-12 pb-8 sm:pb-12 border-b border-slate-700 text-center sm:text-left">
      <div
        className={`${sizeClasses[size]} bg-gradient-to-br from-${gradientFrom}-600 to-${gradientTo}-700 rounded-full mb-4 sm:mb-0 sm:mr-8 flex items-center justify-center shadow-xl`}
      >
        <span className={`text-white font-bold ${textSizes[size]}`}>M</span>
      </div>
      <div>
        <h2 className={`${textSizes[size]} font-bold text-white`}>
          MANUEL S. ENVERGA UNIVERSITY
        </h2>
        <p
          className={`${size === "sm" ? "text-xs sm:text-sm" : "text-base sm:text-lg"} text-slate-300 mt-1 sm:mt-2`}
        >
          FOUNDATION-CANDELARIA, INC.
        </p>
        {size === "md" && (
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Quezon, Philippines
          </p>
        )}
      </div>
    </div>
  );
}