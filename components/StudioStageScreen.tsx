"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type Konva from "konva";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Layers,
  PlusSquare,
  Redo2,
  ShieldCheck,
  Undo2,
} from "lucide-react";
import { useEditor } from "@/hooks/useEditor";
import { useEditorStore } from "@/lib/editorStore";
import { LAYOUTS } from "@/lib/layouts";
import { usePhotoboothStore } from "@/lib/store";
import { TEMPLATES } from "@/lib/templates";
import type { LayoutId, TemplateId } from "@/types/photobooth";
import { DownloadConfetti } from "@/components/DownloadConfetti";
import { EditorComponentsPanel } from "@/components/editor/EditorComponentsPanel";
import { EditorPropertiesPanel } from "@/components/editor/EditorPropertiesPanel";

const KonvaCompositeStage = dynamic(
  () =>
    import("@/components/KonvaCompositeStage").then(
      (mod) => mod.KonvaCompositeStage
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[480px] w-full items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-ink)] bg-[var(--bg-surface)]">
        <span className="font-mono text-xs font-bold uppercase tracking-wider">
          Memuat Editor Kolase...
        </span>
      </div>
    ),
  }
);

interface StudioStageScreenProps {
  onBackToCamera: () => void;
}

export function StudioStageScreen({ onBackToCamera }: StudioStageScreenProps) {
  const selectedLayout = usePhotoboothStore((s) => s.selectedLayout);
  const selectedTemplate = usePhotoboothStore((s) => s.selectedTemplate);
  const photos = usePhotoboothStore((s) => s.photos);
  const slotTransforms = usePhotoboothStore((s) => s.slotTransforms);
  const setSelectedTemplate = usePhotoboothStore((s) => s.setSelectedTemplate);
  const setLayout = usePhotoboothStore((s) => s.setLayout);
  const setSlotTransform = usePhotoboothStore((s) => s.setSlotTransform);
  const resetSlotTransform = usePhotoboothStore((s) => s.resetSlotTransform);
  const resetSession = usePhotoboothStore((s) => s.resetSession);

  const initFromTemplate = useEditorStore((s) => s.initFromTemplate);
  const resetHistory = useEditorStore((s) => s.resetHistory);

  const {
    doc,
    canUndo,
    canRedo,
    pastCount,
    selectedElementId,
    lastAddedElementId,
    setSelectedElementId,
    undo,
    redo,
    updateElement,
  } = useEditor(true);

  const layout = LAYOUTS[selectedLayout];

  // Initialize editor document when layout or template changes
  useEffect(() => {
    initFromTemplate(selectedLayout, selectedTemplate, false);
  }, [initFromTemplate, selectedLayout, selectedTemplate]);

  const stageRef = useRef<Konva.Stage | null>(null);
  const displayScaleRef = useRef(0.4);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(0);
  const [isExporting, setIsExporting] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  // Mobile bottom sheet state
  const [mobileSheetOpen, setMobileSheetOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState<"components" | "properties">(
    "components"
  );

  // Auto-switch mobile bottom sheet to properties when user taps an element on canvas
  const handleSelectElement = useCallback(
    (id: string | null) => {
      setSelectedElementId(id);
      if (id) {
        setMobileTab("properties");
      }
    },
    [setSelectedElementId]
  );

  const handleTemplateSwitch = useCallback(
    (templateId: TemplateId) => {
      setSelectedTemplate(templateId);
      initFromTemplate(selectedLayout, templateId, true);
    },
    [initFromTemplate, selectedLayout, setSelectedTemplate]
  );

  const handleImportLayoutChange = useCallback(
    (nextLayoutId: LayoutId) => {
      setLayout(nextLayoutId);
      setSelectedSlotIndex(0);
    },
    [setLayout]
  );

  // Target >= 1500px on shortest side (exceeds 1200px minimum)
  const shortestSide = Math.min(layout.canvasWidth, layout.canvasHeight);
  const exportMultiplier = Math.max(1.25, 1500 / shortestSide);
  const exportWidth = Math.round(layout.canvasWidth * exportMultiplier);
  const exportHeight = Math.round(layout.canvasHeight * exportMultiplier);

  const handleScaleChange = useCallback((scale: number) => {
    displayScaleRef.current = scale;
  }, []);

  const handleExport = async (format: "png" | "jpeg") => {
    const stage = stageRef.current;
    if (!stage || isExporting) return;

    setIsExporting(true);
    setDownloadSuccess(null);

    await new Promise<void>((resolve) =>
      window.requestAnimationFrame(() => resolve())
    );

    try {
      const currentScale = displayScaleRef.current || 0.4;
      const pixelRatio = exportMultiplier / currentScale;
      const mimeType = format === "png" ? "image/png" : "image/jpeg";

      const dataUrl = stage.toDataURL({
        mimeType,
        quality: format === "jpeg" ? 0.94 : 1,
        pixelRatio,
      });

      const stamp = new Date().toISOString().slice(0, 10);
      const tplSlug =
        doc.templateId === "custom" ? "kustom" : TEMPLATES[doc.templateId].id;
      const filename = `studio-kolase-${layout.id}-${tplSlug}-${stamp}.${
        format === "png" ? "png" : "jpg"
      }`;

      const link = document.createElement("a");
      link.download = filename;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setDownloadSuccess(
        `Berhasil diunduh (${format.toUpperCase()}, ${exportWidth} × ${exportHeight} px)`
      );
      setShowConfetti(true);
      window.setTimeout(() => setShowConfetti(false), 1400);
    } finally {
      setIsExporting(false);
    }
  };

  const handleFotoLagi = () => {
    resetHistory();
    resetSession();
  };

  return (
    <main className="mx-auto max-w-[1440px] px-3 pb-64 pt-4 sm:px-5 lg:pb-8 lg:pt-5">
      <DownloadConfetti active={showConfetti} />

      {/* Top Studio Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-[2.5px] border-[var(--border-ink)] bg-[var(--bg-surface)] p-2.5 shadow-[var(--shadow-kolase)] sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToCamera}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-3 py-2 font-mono text-xs font-bold uppercase"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Ubah Foto</span>
          </button>

          {/* Undo / Redo */}
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled={!canUndo}
              onClick={undo}
              title={`Undo (Ctrl+Z) · ${pastCount} riwayat`}
              aria-label="Undo perubahan terakhir"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 font-mono text-xs font-bold uppercase disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden md:inline">Undo</span>
            </button>

            <button
              type="button"
              disabled={!canRedo}
              onClick={redo}
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo perubahan"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 font-mono text-xs font-bold uppercase disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Redo2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden md:inline">Redo</span>
            </button>
          </div>
        </div>

        {/* Export & Reset Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleExport("jpeg")}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-3.5 py-2 font-mono text-xs font-bold uppercase disabled:opacity-50"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>JPG</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleExport("png")}
            className="kolase-btn-lime inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 py-2 font-display text-sm font-extrabold disabled:opacity-50 sm:px-5"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isExporting ? "Merender..." : "Download PNG"}</span>
          </button>

          <button
            type="button"
            onClick={handleFotoLagi}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[var(--border-ink)] bg-[#FF7A2F] px-3.5 py-2 font-mono text-xs font-bold uppercase text-[#14111F]"
          >
            <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Foto Lagi</span>
          </button>
        </div>
      </div>

      {downloadSuccess && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between gap-2 rounded-2xl border-2 border-[#14111F] bg-[#2BD9C8] px-4 py-2.5 text-xs font-bold text-[#14111F]"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{downloadSuccess}</span>
          </span>
          <span className="hidden items-center gap-1 font-mono text-[11px] sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            100% LOKAL
          </span>
        </div>
      )}

      {/* Desktop 3-Column Studio | Mobile Canvas on Top */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left Components Panel (Desktop only; on Mobile uses Bottom Sheet) */}
        <aside className="kolase-card hidden max-h-[78vh] overflow-y-auto rounded-3xl p-4 lg:col-span-3 lg:block">
          <EditorComponentsPanel
            layoutId={selectedLayout}
            selectedTemplate={selectedTemplate}
            onSelectTemplate={handleTemplateSwitch}
          />
        </aside>

        {/* Center Clean Matte Canvas Area */}
        <section
          aria-label="Canvas editor frame"
          className="flex flex-col items-center justify-center rounded-3xl border-[2.5px] border-[var(--border-ink)] bg-[#E7E2D8] p-3 dark:bg-[#1B1826] sm:p-5 lg:col-span-6"
        >
          <div className="mb-2 flex w-full flex-wrap items-center justify-between gap-2 px-1">
            <span className="font-mono text-[11px] font-bold uppercase text-[#14111F]/70 dark:text-[#F6F0E4]/75">
              {layout.name} · {exportWidth}×{exportHeight} px
            </span>
            <span className="font-mono text-[11px] text-[#14111F]/70 dark:text-[#F6F0E4]/75">
              Seret elemen untuk snap tepi/tengah
            </span>
          </div>

          <KonvaCompositeStage
            layout={layout}
            doc={doc}
            photos={photos}
            slotTransforms={slotTransforms}
            selectedSlotIndex={selectedSlotIndex}
            selectedElementId={selectedElementId}
            lastAddedElementId={lastAddedElementId}
            isExporting={isExporting}
            onSelectSlot={setSelectedSlotIndex}
            onSelectElement={handleSelectElement}
            onUpdateSlotTransform={setSlotTransform}
            onUpdateElement={(id, patch) => updateElement(id, patch, true)}
            stageRef={stageRef}
            onScaleChange={handleScaleChange}
          />
        </section>

        {/* Right Properties & Layers Panel (Desktop only; on Mobile uses Bottom Sheet) */}
        <aside className="kolase-card hidden max-h-[78vh] overflow-y-auto rounded-3xl p-4 lg:col-span-3 lg:block">
          <EditorPropertiesPanel
            layout={layout}
            selectedSlotIndex={selectedSlotIndex}
            slotTransforms={slotTransforms}
            onSelectSlot={setSelectedSlotIndex}
            onUpdateSlotTransform={setSlotTransform}
            onResetSlotTransform={resetSlotTransform}
            onImportLayoutChange={handleImportLayoutChange}
          />
        </aside>
      </div>

      {/* Mobile Bottom Sheet (< lg) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t-[2.5px] border-[var(--border-ink)] bg-[var(--bg-surface)] shadow-[0_-8px_28px_rgba(20,17,31,0.2)] lg:hidden">
        {/* Bottom Sheet Header / Tab Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-ink)]/20 px-3 py-2">
          <div className="flex flex-1 gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileTab("components");
                setMobileSheetOpen(true);
              }}
              className={`flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--border-ink)] px-3 font-mono text-xs font-bold uppercase ${
                mobileTab === "components"
                  ? "bg-[#C6F432] text-[#14111F]"
                  : "bg-[var(--bg-surface-alt)]"
              }`}
            >
              <PlusSquare className="h-4 w-4" aria-hidden="true" />
              <span>Tambah</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileTab("properties");
                setMobileSheetOpen(true);
              }}
              className={`flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--border-ink)] px-3 font-mono text-xs font-bold uppercase ${
                mobileTab === "properties"
                  ? "bg-[#6C4DFF] text-[#F6F0E4]"
                  : "bg-[var(--bg-surface-alt)]"
              }`}
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>Properti</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileSheetOpen((prev) => !prev)}
            aria-label={
              mobileSheetOpen
                ? "Ciutkan panel editor"
                : "Buka panel editor"
            }
            className="flex min-h-[42px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)]"
          >
            {mobileSheetOpen ? (
              <ChevronDown className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Bottom Sheet Body */}
        {mobileSheetOpen && (
          <div className="max-h-[42vh] overflow-y-auto p-3.5 pb-6">
            {mobileTab === "components" ? (
              <EditorComponentsPanel
                layoutId={selectedLayout}
                selectedTemplate={selectedTemplate}
                onSelectTemplate={handleTemplateSwitch}
              />
            ) : (
              <EditorPropertiesPanel
                layout={layout}
                selectedSlotIndex={selectedSlotIndex}
                slotTransforms={slotTransforms}
                onSelectSlot={setSelectedSlotIndex}
                onUpdateSlotTransform={setSlotTransform}
                onResetSlotTransform={resetSlotTransform}
                onImportLayoutChange={handleImportLayoutChange}
              />
            )}
          </div>
        )}
      </div>
    </main>
  );
}
