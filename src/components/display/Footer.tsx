"use client";

interface FooterProps {
  variant?: "red" | "purple" | "slate";
}

export default function Footer({ variant = "red" }: FooterProps) {
  const gradients = {
    red: "from-red-900 via-red-800 to-red-900",
    purple: "from-slate-900 to-slate-800",
    slate: "from-[#800000] via-red-800 to-[#800000]",
  };

  const borders = {
    red: "border-red-700",
    purple: "border-purple-500",
    slate: "border-[#800000]",
  };

  return (
    <div
      className={`flex-shrink-0 border-t-2 ${borders[variant]} bg-gradient-to-r ${gradients[variant]} py-1 text-center text-white`}
    >
      <div className="text-xs font-semibold">
        ©2026 Manuel S. Enverga University Foundation - Candelaria Inc. All
        Rights Reserved.
      </div>
      <div className="text-xs opacity-85">
        Developers: Kim Lester Lubi Evangelista &amp; Ronnel F. Maala
      </div>
    </div>
  );
}
