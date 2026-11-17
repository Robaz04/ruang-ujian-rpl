"use client";

import { createContext, useCallback, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

type Theme = "dark" | "light";
type ThemeContextValue = { theme: Theme; toggleTheme: () => void; ready: boolean };

const STORAGE_KEY = "ruang-ujian-theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const initialize = () => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        const initialTheme: Theme = saved === "light" || saved === "dark" ? saved : "dark";
        setTheme(initialTheme);
        document.documentElement.setAttribute("data-theme", initialTheme);
      } catch {
        document.documentElement.setAttribute("data-theme", "dark");
      }
      setHydrated(true);
    };
    const timer = window.setTimeout(initialize, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.setAttribute("data-theme", theme);
  }, [hydrated, theme]);


  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.setAttribute("data-theme", next);
    } catch {
      // ignore
    }
    setTheme(next);
  }, [theme]);

  const value = useMemo<ThemeContextValue>(() => ({ theme, toggleTheme, ready: hydrated }), [theme, toggleTheme, hydrated]);

  return (
    <ThemeContext.Provider value={value}>
      <div className="app-shell" data-theme={hydrated ? theme : undefined}>{children}</div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}
