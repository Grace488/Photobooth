"use client";

import { Moon, ShieldCheck, Sun } from "lucide-react";
import { usePhotoboothStore } from "@/lib/store";

interface HeaderBarProps {
  stepLabel: string;
  onLogoClick?: () => void;
}

export function HeaderBar({ stepLabel, onLogoClick }: HeaderBarProps) {
  const theme = usePhotoboothStore((s) => s.theme);
  const toggleTheme = usePhotoboothStore((s) => s.toggleTheme);

  return (
    <header className="relative z-30 w-full border-b-[2.5px] border-[var(--border-ink)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onLogoClick}
          className="group flex min-h-[44px] items-center gap-2.5 text-left focus-visible:rounded-lg"
          aria-label="Studio Kolase - Kembali ke halaman awal"
        >
          <span
            aria-hidden="true"
            className="holo-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[var(--border-ink)] text-[#14111F] font-display text-lg font-extrabold transition-transform duration-200 group-hover:-rotate-6"
          >
            SK
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-base font-extrabold tracking-tight sm:text-lg">
              STUDIO KOLASE
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
              PHOTOBOOTH WEB
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden items-center gap-1.5 rounded-full border-2 border-[var(--border-ink)] bg-[#2BD9C8] px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#14111F] md:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            100% LOKAL · TANPA SERVER
          </span>

          <span className="rounded-lg border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider">
            {stepLabel}
          </span>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 font-mono text-xs font-bold uppercase tracking-wider shadow-[3px_3px_0px_var(--border-ink)] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5"
            aria-label={
              theme === "light"
                ? "Aktifkan mode gelap"
                : "Aktifkan mode terang"
            }
          >
            {theme === "light" ? (
              <>
                <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">GELAP</span>
              </>
            ) : (
              <>
                <Sun className="h-4 w-4 shrink-0 text-[#C6F432]" aria-hidden="true" />
                <span className="hidden sm:inline">TERANG</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
