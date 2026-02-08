"use client";

import * as React from "react";
import { Moon, Sun, Laptop, Palette } from "lucide-react";
import { useTheme } from "next-themes";

const colors = [
  { name: "Zinc", class: "theme-zinc", color: "bg-zinc-500" },
  { name: "Blue", class: "theme-blue", color: "bg-blue-500" },
  { name: "Green", class: "theme-green", color: "bg-green-500" },
  { name: "Orange", class: "theme-orange", color: "bg-orange-500" },
  { name: "Rose", class: "theme-rose", color: "bg-rose-500" },
  { name: "Violet", class: "theme-violet", color: "bg-violet-500" },
  { name: "Yellow", class: "theme-yellow", color: "bg-yellow-500" },
];

export function ThemeColorPicker() {
  const { theme, setTheme } = useTheme();
  const [colorTheme, setColorTheme] = React.useState("theme-zinc");
  const [isOpen, setIsOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  // Initialize color from local storage or default
  React.useEffect(() => {
    const savedColor = localStorage.getItem("theme-color") || "theme-zinc";
    setColorTheme(savedColor);
    document.body.classList.add(savedColor);
    
    // Cleanup other classes
    colors.forEach(c => {
      if (c.class !== savedColor) document.body.classList.remove(c.class);
    });
  }, []);

  const handleColorChange = (newColor: string) => {
    // Remove old
    colors.forEach(c => document.body.classList.remove(c.class));
    // Add new
    document.body.classList.add(newColor);
    setColorTheme(newColor);
    localStorage.setItem("theme-color", newColor);
  };

  // Click outside to close
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors border border-border"
      >
        <Palette className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-medium hidden md:inline">Theme</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-card border border-border rounded-lg shadow-lg p-4 z-50 animate-in fade-in zoom-in-95 duration-200">
          <div className="space-y-4">
            
            {/* Mode Toggle */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Mode</p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => setTheme("light")}
                  className={`flex items-center justify-center gap-2 px-2 py-1.5 rounded-md text-xs font-medium border transition-all ${
                    theme === "light" 
                      ? "border-primary bg-primary/10 text-primary" 
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  Light
                </button>
                <button
                  onClick={() => setTheme("dark")}
                  className={`flex items-center justify-center gap-2 px-2 py-1.5 rounded-md text-xs font-medium border transition-all ${
                    theme === "dark" 
                      ? "border-primary bg-primary/10 text-primary" 
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  Dark
                </button>
                <button
                  onClick={() => setTheme("system")}
                  className={`flex items-center justify-center gap-2 px-2 py-1.5 rounded-md text-xs font-medium border transition-all ${
                    theme === "system" 
                      ? "border-primary bg-primary/10 text-primary" 
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5" />
                  System
                </button>
              </div>
            </div>

            {/* Color Picker */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Primary Color</p>
              <div className="grid grid-cols-4 gap-2">
                {colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => handleColorChange(c.class)}
                    className={`group relative flex items-center justify-center w-full aspect-square rounded-full border-2 transition-all ${
                      colorTheme === c.class 
                        ? "border-primary ring-2 ring-primary/20 scale-110" 
                        : "border-transparent hover:scale-105"
                    }`}
                    title={c.name}
                  >
                    <div className={`w-8 h-8 rounded-full ${c.color} shadow-sm border border-black/5`} />
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}