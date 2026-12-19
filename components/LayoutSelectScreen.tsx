"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { LAYOUT_LIST } from "@/lib/layouts";
import { usePhotoboothStore } from "@/lib/store";
import type { LayoutConfig } from "@/types/photobooth";

interface LayoutSelectScreenProps {
  onBack: () => void;
  onContinue: () => void;
}

function LayoutShapePreview({
  layout,
  selected,
}: {
  layout: LayoutConfig;
  selected: boolean;
}) {
  const viewBoxW = layout.canvasWidth;
  const viewBoxH = layout.canvasHeight;

  return (
    <div className="flex h-44 w-full items-center justify-center rounded-2xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] p-3">
      <svg
        viewBox={`0 0 ${viewBoxW} ${viewBoxH}`}
        className="h-full max-h-36 w-auto drop-shadow-[3px_3px_0px_var(--border-ink)]"
        aria-hidden="true"
      >
        <rect
          x="0"
          y="0"
          width={viewBoxW}
          height={viewBoxH}
          rx="48"
          fill={selected ? "#C6F432" : "#FFFDF8"}
          stroke="#14111F"
          strokeWidth="28"
        />
        {layout.slots.map((slot) => (
          <rect
            key={slot.index}
            x={slot.x}
            y={slot.y}
            width={slot.width}
            height={slot.height}
            rx="24"
            fill={selected ? "#14111F" : "#6C4DFF"}
            fillOpacity={selected ? 0.92 : 0.22}
            stroke="#14111F"
            strokeWidth="20"
          />
        ))}
        {/* Footer zine accent bar */}
        <rect
          x={viewBoxW * 0.24}
          y={viewBoxH - 130}
          width={viewBoxW * 0.52}
          height="36"
          rx="18"
          fill="#14111F"
          fillOpacity={selected ? 0.85 : 0.35}
        />
      </svg>
    </div>
  );
}

export function LayoutSelectScreen({
  onBack,
  onContinue,
}: LayoutSelectScreenProps) {
  const selectedLayout = usePhotoboothStore((s) => s.selectedLayout);
  const setLayout = usePhotoboothStore((s) => s.setLayout);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider shadow-[3px_3px_0px_var(--border-ink)] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Kembali</span>
        </button>

        <span className="rounded-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3.5 py-1.5 font-mono text-xs font-bold uppercase tracking-wider">
          PILIH 1 DARI 5 FORMAT
        </span>
      </div>

      <div className="mb-8 max-w-2xl">
        <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#6C4DFF] dark:text-[#2BD9C8]">
          LANGKAH 01 · BENTUK CETAKAN
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
          Pilih{" "}
          <span className="font-serif font-normal italic text-[#6C4DFF] dark:text-[#C6F432]">
            layout
          </span>{" "}
          photobooth
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)] sm:text-base">
          Setiap layout menentukan jumlah jepretan dan proporsi bingkai kolase
          nantinya.
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label="Pilihan layout photobooth"
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {LAYOUT_LIST.map((layout) => {
          const isSelected = selectedLayout === layout.id;
          return (
            <button
              key={layout.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setLayout(layout.id)}
              className={`kolase-card relative flex cursor-pointer flex-col rounded-3xl p-4 text-left transition-transform duration-150 hover:-translate-y-1 ${
                isSelected
                  ? "ring-4 ring-[#6C4DFF] dark:ring-[#C6F432]"
                  : ""
              }`}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <span
                  className={`rounded-full border-2 border-[var(--border-ink)] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase ${
                    isSelected
                      ? "bg-[#C6F432] text-[#14111F]"
                      : "bg-[var(--bg-surface-alt)]"
                  }`}
                >
                  {layout.badge}
                </span>

                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--border-ink)] ${
                    isSelected
                      ? "bg-[#6C4DFF] text-[#F6F0E4]"
                      : "bg-transparent text-transparent"
                  }`}
                >
                  <Check className="h-4 w-4" />
                </span>
              </div>

              <LayoutShapePreview layout={layout} selected={isSelected} />

              <div className="mt-4">
                <h2 className="font-display text-xl font-extrabold">
                  {layout.name}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
                  {layout.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Primary Continue Action */}
      <div className="mt-8 flex flex-col items-stretch justify-between gap-4 rounded-3xl border-[2.5px] border-[var(--border-ink)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-kolase)] sm:flex-row sm:items-center sm:p-5">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Layout Terpilih
          </p>
          <p className="font-display text-xl font-extrabold">
            {LAYOUT_LIST.find((l) => l.id === selectedLayout)?.name} (
            {LAYOUT_LIST.find((l) => l.id === selectedLayout)?.slotCount} foto)
          </p>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="kolase-btn-lime inline-flex min-h-[52px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-7 py-3.5 font-display text-lg font-extrabold"
        >
          <span>Lanjut ke Sesi Foto</span>
          <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}
