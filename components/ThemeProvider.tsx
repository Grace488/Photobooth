"use client";

import { useEffect } from "react";
import { usePhotoboothStore } from "@/lib/store";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = usePhotoboothStore((s) => s.theme);
  const lowPerfMode = usePhotoboothStore((s) => s.lowPerfMode);
  const setTheme = usePhotoboothStore((s) => s.setTheme);
  const setLowPerfMode = usePhotoboothStore((s) => s.setLowPerfMode);

  // Respect system color-scheme preference on initial mount
  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersDark = window.matchMedia?.(
      "(prefers-color-scheme: dark)"
    ).matches;
    if (prefersDark) {
      setTheme("dark");
    }

    // Detect low-performance devices to dial down heavy grain/mesh effects
    const cores = navigator.hardwareConcurrency ?? 8;
    const navWithMem = navigator as Navigator & { deviceMemory?: number };
    const memory = navWithMem.deviceMemory ?? 8;
    if (cores <= 2 || memory <= 2) {
      setLowPerfMode(true);
    }
  }, [setLowPerfMode, setTheme]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (lowPerfMode) {
      root.classList.add("low-perf");
    } else {
      root.classList.remove("low-perf");
    }
  }, [lowPerfMode]);

  return <>{children}</>;
}
