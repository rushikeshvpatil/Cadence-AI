"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sun, Moon, Plus } from "lucide-react";

export default function Navbar() {
  const pathname = usePathname();
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const savedTheme = localStorage.getItem("cadence_theme") as "dark" | "light" | null;
    const active = savedTheme || "dark";
    setTheme(active);
    document.documentElement.classList.toggle("dark", active === "dark");
    document.documentElement.classList.toggle("light", active === "light");
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("cadence_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.classList.toggle("light", next === "light");
  };

  return (
    <header className="border-b border-borderApp bg-bgApp/90 backdrop-blur-md sticky top-0 z-50 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        {/* Understated Archive Label */}
        <Link href="/" className="flex items-baseline gap-2.5 group">
          <span className="font-serif text-lg tracking-tight text-textMain font-normal">
            Cadence
          </span>
          <span className="text-[10px] font-mono text-textSubtle uppercase tracking-widest">
            № Archive
          </span>
        </Link>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          {/* Clean Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-md text-textMuted hover:text-textMain hover:bg-surfaceHover transition-all"
            title="Toggle theme"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-accentAmber" />
            ) : (
              <Moon className="w-4 h-4 text-accentIris" />
            )}
          </button>

          {pathname !== "/upload" && (
            <Link
              href="/upload"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surfaceRaised border border-borderApp hover:border-borderHover text-xs font-medium text-textMain transition-all hover:scale-[1.01]"
            >
              <Plus className="w-3.5 h-3.5 text-accentAmber" />
              <span>Record</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
