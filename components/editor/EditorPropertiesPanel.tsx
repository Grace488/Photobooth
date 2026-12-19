"use client";

import { useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileJson,
  Layers,
  Move,
  Palette,
  RotateCcw,
  Trash2,
  Upload,
  ZoomIn,
} from "lucide-react";
import { COLOR_PALETTE, FONT_OPTIONS } from "@/lib/editorCatalog";
import { useEditorStore } from "@/lib/editorStore";
import {
  buildFrameDesignJson,
  parseAndValidateFrameJson,
  triggerJsonDownload,
} from "@/lib/frameJson";
import type {
  CanvasElement,
  ElementFontFamily,
  LayoutConfig,
  LayoutId,
  SlotTransform,
} from "@/types/photobooth";

interface EditorPropertiesPanelProps {
  layout: LayoutConfig;
  selectedSlotIndex: number;
  slotTransforms: SlotTransform[];
  onSelectSlot: (idx: number) => void;
  onUpdateSlotTransform: (idx: number, patch: Partial<SlotTransform>) => void;
  onResetSlotTransform: (idx: number) => void;
  onImportLayoutChange: (layoutId: LayoutId) => void;
}

function getElementLabel(el: CanvasElement): string {
  if (el.type === "text") return el.text.slice(0, 18) || "Teks";
  if (el.type === "sticker") return el.label || el.emoji || "Stiker";
  if (el.type === "overlay") return el.label || "Overlay PNG";
  return `Bentuk (${el.shapeKind})`;
}

export function EditorPropertiesPanel({
  layout,
  selectedSlotIndex,
  slotTransforms,
  onSelectSlot,
  onUpdateSlotTransform,
  onResetSlotTransform,
  onImportLayoutChange,
}: EditorPropertiesPanelProps) {
  const doc = useEditorStore((s) => s.doc);
  const selectedElementId = useEditorStore((s) => s.selectedElementId);
  const setSelectedElementId = useEditorStore((s) => s.setSelectedElementId);
  const updateFrameStyle = useEditorStore((s) => s.updateFrameStyle);
  const setFrameName = useEditorStore((s) => s.setFrameName);
  const loadDocument = useEditorStore((s) => s.loadDocument);
  const updateElement = useEditorStore((s) => s.updateElement);
  const duplicateElement = useEditorStore((s) => s.duplicateElement);
  const deleteElement = useEditorStore((s) => s.deleteElement);
  const moveElementLayer = useEditorStore((s) => s.moveElementLayer);

  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const [jsonStatus, setJsonStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleExportJson = () => {
    const payload = buildFrameDesignJson(layout.id, doc);
    triggerJsonDownload(payload);
    setJsonStatus({
      type: "success",
      text: "Desain frame diekspor sebagai JSON (tanpa foto).",
    });
  };

  const handleImportJsonFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setJsonStatus(null);
    try {
      const text = await file.text();
      const result = parseAndValidateFrameJson(text);
      if (!result.ok) {
        // Keep current design untouched when invalid
        setJsonStatus({
          type: "error",
          text: `JSON tidak valid: ${result.error} Desain lama dipertahankan.`,
        });
        return;
      }

      loadDocument(result.doc, result.layoutId);
      if (result.layoutId !== layout.id) {
        onImportLayoutChange(result.layoutId);
      }
      setJsonStatus({
        type: "success",
        text: `Desain "${result.doc.frameName}" berhasil dimuat (${result.doc.elements.length} elemen).`,
      });
    } catch {
      setJsonStatus({
        type: "error",
        text: "Gagal membaca file JSON. Desain lama tetap aman.",
      });
    } finally {
      e.target.value = "";
    }
  };

  const selectedElement =
    doc.elements.find((el) => el.id === selectedElementId) ?? null;

  const layersTopToBottom = [...doc.elements].sort(
    (a, b) => b.zIndex - a.zIndex
  );

  const activeTransform = slotTransforms[selectedSlotIndex] ?? {
    panX: 0,
    panY: 0,
    zoom: 1,
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Selected Element Inspector */}
      {selectedElement ? (
        <section className="rounded-2xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#6C4DFF] dark:text-[#C6F432]">
              ELEMEN TERPILIH
            </span>
            <button
              type="button"
              onClick={() => setSelectedElementId(null)}
              className="cursor-pointer font-mono text-[10px] font-bold uppercase underline"
            >
              Lepas Pilihan
            </button>
          </div>

          <p className="mt-1 truncate font-display text-base font-extrabold">
            {getElementLabel(selectedElement)}
          </p>

          {/* Quick Actions: Duplicate, Delete, Layer Order */}
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => moveElementLayer(selectedElement.id, "up")}
              title="Naikkan layer"
              aria-label="Naikkan layer"
              className="flex min-h-[40px] cursor-pointer items-center justify-center rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)]"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => moveElementLayer(selectedElement.id, "down")}
              title="Turunkan layer"
              aria-label="Turunkan layer"
              className="flex min-h-[40px] cursor-pointer items-center justify-center rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)]"
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => duplicateElement(selectedElement.id)}
              title="Duplikat elemen"
              aria-label="Duplikat elemen"
              className="flex min-h-[40px] cursor-pointer items-center justify-center rounded-xl border-2 border-[var(--border-ink)] bg-[#2BD9C8] text-[#14111F]"
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => deleteElement(selectedElement.id)}
              title="Hapus elemen"
              aria-label="Hapus elemen"
              className="flex min-h-[40px] cursor-pointer items-center justify-center rounded-xl border-2 border-[var(--border-ink)] bg-[#FF7A2F] text-[#14111F]"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Text Properties */}
          {selectedElement.type === "text" && (
            <div className="mt-4 flex flex-col gap-3">
              <label className="block">
                <span className="mb-1 block font-mono text-[11px] font-bold uppercase">
                  Isi Teks
                </span>
                <textarea
                  rows={2}
                  value={selectedElement.text}
                  onChange={(e) =>
                    updateElement(selectedElement.id, { text: e.target.value })
                  }
                  className="w-full rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-mono text-[11px] font-bold uppercase">
                  Font (6 Pilihan)
                </span>
                <select
                  value={selectedElement.fontFamily}
                  onChange={(e) =>
                    updateElement(selectedElement.id, {
                      fontFamily: e.target.value as ElementFontFamily,
                    })
                  }
                  className="min-h-[42px] w-full rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-sm font-medium"
                >
                  {FONT_OPTIONS.map((opt) => (
                    <option key={opt.family} value={opt.family}>
                      {opt.label} ({opt.tag})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <div className="mb-1 flex justify-between font-mono text-[11px] font-bold uppercase">
                  <span>Ukuran Font</span>
                  <span>{selectedElement.fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={140}
                  step={2}
                  value={selectedElement.fontSize}
                  onChange={(e) =>
                    updateElement(selectedElement.id, {
                      fontSize: Number(e.target.value),
                    })
                  }
                  className="h-2.5 w-full cursor-pointer accent-[#6C4DFF]"
                />
              </label>

              <div>
                <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase">
                  Perataan Teks
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { val: "left", Icon: AlignLeft, label: "Kiri" },
                      { val: "center", Icon: AlignCenter, label: "Tengah" },
                      { val: "right", Icon: AlignRight, label: "Kanan" },
                    ] as const
                  ).map(({ val, Icon, label }) => (
                    <button
                      key={val}
                      type="button"
                      aria-label={`Rata ${label}`}
                      onClick={() =>
                        updateElement(selectedElement.id, { align: val })
                      }
                      className={`flex min-h-[38px] cursor-pointer items-center justify-center rounded-lg border-2 border-[var(--border-ink)] ${
                        selectedElement.align === val
                          ? "bg-[#C6F432] text-[#14111F]"
                          : "bg-[var(--bg-surface)]"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase">
                  Warna Teks
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {COLOR_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Warna teks ${hex}`}
                      onClick={() =>
                        updateElement(selectedElement.id, { fill: hex })
                      }
                      className={`h-7 w-7 cursor-pointer rounded-full border-2 border-[var(--border-ink)] ${
                        selectedElement.fill === hex
                          ? "ring-2 ring-[#6C4DFF] ring-offset-1"
                          : ""
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Pilih warna teks kustom"
                    value={selectedElement.fill}
                    onChange={(e) =>
                      updateElement(selectedElement.id, { fill: e.target.value })
                    }
                    className="h-7 w-8 cursor-pointer rounded border border-[var(--border-ink)] bg-transparent p-0"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Shape Properties */}
          {selectedElement.type === "shape" && (
            <div className="mt-4 flex flex-col gap-3">
              <div>
                <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase">
                  Warna Bentuk
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {COLOR_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Warna bentuk ${hex}`}
                      onClick={() =>
                        updateElement(selectedElement.id, { fill: hex })
                      }
                      className={`h-7 w-7 cursor-pointer rounded-full border-2 border-[var(--border-ink)] ${
                        selectedElement.fill === hex
                          ? "ring-2 ring-[#6C4DFF] ring-offset-1"
                          : ""
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Pilih warna bentuk kustom"
                    value={selectedElement.fill}
                    onChange={(e) =>
                      updateElement(selectedElement.id, { fill: e.target.value })
                    }
                    className="h-7 w-8 cursor-pointer rounded border border-[var(--border-ink)] bg-transparent p-0"
                  />
                </div>
              </div>

              {selectedElement.shapeKind === "rect" && (
                <label className="block">
                  <div className="mb-1 flex justify-between font-mono text-[11px] font-bold uppercase">
                    <span>Sudut Membulat</span>
                    <span>{selectedElement.cornerRadius ?? 0}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={64}
                    step={2}
                    value={selectedElement.cornerRadius ?? 0}
                    onChange={(e) =>
                      updateElement(selectedElement.id, {
                        cornerRadius: Number(e.target.value),
                      })
                    }
                    className="h-2.5 w-full cursor-pointer accent-[#6C4DFF]"
                  />
                </label>
              )}
            </div>
          )}

          {/* Common Rotation & Opacity */}
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--border-ink)]/20 pt-3">
            <label className="block">
              <div className="mb-1 flex justify-between font-mono text-[10px] font-bold uppercase">
                <span>Rotasi</span>
                <span>{selectedElement.rotation}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                step={2}
                value={selectedElement.rotation}
                onChange={(e) =>
                  updateElement(selectedElement.id, {
                    rotation: Number(e.target.value),
                  })
                }
                className="h-2 w-full cursor-pointer accent-[#6C4DFF]"
              />
            </label>

            <label className="block">
              <div className="mb-1 flex justify-between font-mono text-[10px] font-bold uppercase">
                <span>Opasitas</span>
                <span>{Math.round(selectedElement.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={selectedElement.opacity}
                onChange={(e) =>
                  updateElement(selectedElement.id, {
                    opacity: Number(e.target.value),
                  })
                }
                className="h-2 w-full cursor-pointer accent-[#6C4DFF]"
              />
            </label>
          </div>
        </section>
      ) : null}

      {/* Frame Style Controls */}
      <section>
        <div className="mb-2.5 flex items-center gap-2">
          <Palette className="h-4 w-4 text-[#FF7A2F]" aria-hidden="true" />
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider">
            Latar &amp; Border Frame
          </h2>
        </div>

        <div className="space-y-3 rounded-2xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] p-3.5">
          <div>
            <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase">
              Warna Latar Frame
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {COLOR_PALETTE.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Latar frame ${hex}`}
                  onClick={() => updateFrameStyle({ backgroundColor: hex })}
                  className={`h-7 w-7 cursor-pointer rounded-full border-2 border-[var(--border-ink)] ${
                    !doc.style.backgroundGradient &&
                    doc.style.backgroundColor === hex
                      ? "ring-2 ring-[#6C4DFF] ring-offset-1"
                      : ""
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <input
                type="color"
                aria-label="Warna latar frame kustom"
                value={doc.style.backgroundColor}
                onChange={(e) =>
                  updateFrameStyle({ backgroundColor: e.target.value })
                }
                className="h-7 w-8 cursor-pointer rounded border border-[var(--border-ink)] bg-transparent p-0"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-mono text-[11px] font-bold uppercase">
              Warna Border Frame
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {COLOR_PALETTE.slice(0, 7).map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Border frame ${hex}`}
                  onClick={() => updateFrameStyle({ borderColor: hex })}
                  className={`h-7 w-7 cursor-pointer rounded-full border-2 border-[var(--border-ink)] ${
                    doc.style.borderColor === hex
                      ? "ring-2 ring-[#6C4DFF] ring-offset-1"
                      : ""
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <input
                type="color"
                aria-label="Warna border frame kustom"
                value={doc.style.borderColor}
                onChange={(e) =>
                  updateFrameStyle({ borderColor: e.target.value })
                }
                className="h-7 w-8 cursor-pointer rounded border border-[var(--border-ink)] bg-transparent p-0"
              />
            </div>
          </div>

          <label className="block">
            <div className="mb-1 flex justify-between font-mono text-[11px] font-bold uppercase">
              <span>Ketebalan Border</span>
              <span>{doc.style.borderWidth}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={28}
              step={2}
              value={doc.style.borderWidth}
              onChange={(e) =>
                updateFrameStyle({ borderWidth: Number(e.target.value) })
              }
              className="h-2.5 w-full cursor-pointer accent-[#6C4DFF]"
            />
          </label>

          <label className="block">
            <div className="mb-1 flex justify-between font-mono text-[11px] font-bold uppercase">
              <span>Sudut Membulat Frame</span>
              <span>{doc.style.cornerRadius}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={64}
              step={2}
              value={doc.style.cornerRadius}
              onChange={(e) =>
                updateFrameStyle({ cornerRadius: Number(e.target.value) })
              }
              className="h-2.5 w-full cursor-pointer accent-[#6C4DFF]"
            />
          </label>

          <label className="block">
            <div className="mb-1 flex justify-between font-mono text-[11px] font-bold uppercase">
              <span>Sudut Membulat Slot Foto</span>
              <span>{doc.style.slotCornerRadius}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={48}
              step={2}
              value={doc.style.slotCornerRadius}
              onChange={(e) =>
                updateFrameStyle({ slotCornerRadius: Number(e.target.value) })
              }
              className="h-2.5 w-full cursor-pointer accent-[#6C4DFF]"
            />
          </label>
        </div>
      </section>

      {/* Slot Photo Pan & Zoom */}
      <section>
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider">
            <Move className="h-3.5 w-3.5 text-[#2BD9C8]" aria-hidden="true" />
            <span>Posisi &amp; Zoom Foto</span>
          </span>
          <button
            type="button"
            onClick={() => onResetSlotTransform(selectedSlotIndex)}
            className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-2 py-0.5 font-mono text-[10px] font-bold uppercase"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        <div className="rounded-2xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] p-3">
          <div className="flex flex-wrap gap-1.5">
            {layout.slots.map((slot) => (
              <button
                key={slot.index}
                type="button"
                onClick={() => onSelectSlot(slot.index)}
                className={`min-h-[36px] min-w-[44px] cursor-pointer rounded-lg border-2 border-[var(--border-ink)] px-2.5 font-mono text-xs font-bold ${
                  selectedSlotIndex === slot.index
                    ? "bg-[#6C4DFF] text-[#F6F0E4]"
                    : "bg-[var(--bg-surface)]"
                }`}
              >
                #{slot.index + 1}
              </button>
            ))}
          </div>

          <label className="mt-3 block">
            <div className="mb-1 flex items-center justify-between font-mono text-[11px] font-bold">
              <span className="inline-flex items-center gap-1">
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Zoom Slot #{selectedSlotIndex + 1}</span>
              </span>
              <span>{activeTransform.zoom.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={1}
              max={2.4}
              step={0.05}
              value={activeTransform.zoom}
              onChange={(e) =>
                onUpdateSlotTransform(selectedSlotIndex, {
                  zoom: Number(e.target.value),
                })
              }
              className="h-2.5 w-full cursor-pointer accent-[#6C4DFF]"
            />
          </label>
        </div>
      </section>

      {/* Layer List */}
      <section>
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Urutan Layer ({layersTopToBottom.length})</span>
          </span>
        </div>

        {layersTopToBottom.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed border-[var(--border-ink)] p-3 text-center text-xs text-[var(--text-muted)]">
            Belum ada elemen tambahan. Tambahkan stiker, teks, atau bentuk di
            panel kiri.
          </p>
        ) : (
          <ul className="flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1">
            {layersTopToBottom.map((el) => {
              const isSelected = el.id === selectedElementId;
              return (
                <li
                  key={el.id}
                  className={`flex items-center gap-1.5 rounded-xl border-2 border-[var(--border-ink)] px-2.5 py-1.5 ${
                    isSelected
                      ? "bg-[#C6F432] text-[#14111F]"
                      : "bg-[var(--bg-surface-alt)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedElementId(el.id)}
                    className="min-w-0 flex-1 cursor-pointer truncate text-left font-sans text-xs font-bold"
                  >
                    {getElementLabel(el)}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateElement(el.id, { visible: !el.visible })
                    }
                    aria-label={
                      el.visible ? "Sembunyikan layer" : "Tampilkan layer"
                    }
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md hover:bg-black/10"
                  >
                    {el.visible ? (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 opacity-55" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => moveElementLayer(el.id, "up")}
                    aria-label="Naikkan layer"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md hover:bg-black/10"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => moveElementLayer(el.id, "down")}
                    aria-label="Turunkan layer"
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md hover:bg-black/10"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Export / Import Frame Design JSON (without user photos) */}
      <section className="border-t border-[var(--border-ink)]/20 pt-4">
        <input
          ref={jsonInputRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          aria-label="Impor file desain frame JSON"
          onChange={(e) => void handleImportJsonFile(e)}
        />

        <div className="mb-2 flex items-center gap-2">
          <FileJson className="h-4 w-4 text-[#6C4DFF] dark:text-[#C6F432]" aria-hidden="true" />
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider">
            Desain Frame JSON
          </h2>
        </div>

        <div className="space-y-2.5 rounded-2xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] p-3">
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] font-bold uppercase">
              Nama Desain
            </span>
            <input
              type="text"
              value={doc.frameName}
              onChange={(e) => setFrameName(e.target.value)}
              placeholder="Nama frame kolasemu"
              className="min-h-[38px] w-full rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-bold"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--border-ink)] bg-[#C6F432] px-2.5 py-2 font-mono text-[11px] font-bold uppercase text-[#14111F]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ekspor JSON</span>
            </button>

            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-2 font-mono text-[11px] font-bold uppercase"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Impor JSON</span>
            </button>
          </div>

          <p className="text-[11px] leading-snug text-[var(--text-muted)]">
            Hanya menyimpan struktur frame &amp; elemen. Foto tidak ikut
            diekspor.
          </p>

          {jsonStatus && (
            <p
              role={jsonStatus.type === "error" ? "alert" : "status"}
              className={`rounded-xl border-2 border-[#14111F] px-3 py-2 text-xs font-bold text-[#14111F] ${
                jsonStatus.type === "error" ? "bg-[#FF7A2F]" : "bg-[#2BD9C8]"
              }`}
            >
              {jsonStatus.text}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
