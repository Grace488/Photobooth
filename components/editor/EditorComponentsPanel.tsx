"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  Check,
  ImagePlus,
  Shapes,
  Sparkles,
  Sticker,
  Type,
} from "lucide-react";
import {
  EMOJI_STICKERS,
  SHAPE_PRESETS,
  SVG_STICKERS,
} from "@/lib/editorCatalog";
import { useEditorStore } from "@/lib/editorStore";
import { readOverlayFrameFile } from "@/lib/frameJson";
import { TEMPLATE_LIST } from "@/lib/templates";
import type { LayoutId, TemplateId } from "@/types/photobooth";

interface EditorComponentsPanelProps {
  layoutId: LayoutId;
  selectedTemplate: TemplateId;
  onSelectTemplate: (templateId: TemplateId) => void;
}

export function EditorComponentsPanel({
  layoutId,
  selectedTemplate,
  onSelectTemplate,
}: EditorComponentsPanelProps) {
  const addTextElement = useEditorStore((s) => s.addTextElement);
  const addStickerElement = useEditorStore((s) => s.addStickerElement);
  const addShapeElement = useEditorStore((s) => s.addShapeElement);
  const addOverlayElement = useEditorStore((s) => s.addOverlayElement);
  const currentTemplateId = useEditorStore((s) => s.doc.templateId);

  const overlayInputRef = useRef<HTMLInputElement | null>(null);
  const [overlayError, setOverlayError] = useState<string | null>(null);
  const [isLoadingOverlay, setIsLoadingOverlay] = useState(false);

  const handleOverlayFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setOverlayError(null);
    setIsLoadingOverlay(true);
    try {
      const overlay = await readOverlayFrameFile(file);
      addOverlayElement(layoutId, overlay);
    } catch (err) {
      setOverlayError(
        err instanceof Error ? err.message : "Gagal memuat file overlay."
      );
    } finally {
      setIsLoadingOverlay(false);
      e.target.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <input
        ref={overlayInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        aria-label="Unggah overlay frame PNG, JPG, atau WEBP maksimal 5 MB"
        onChange={(e) => void handleOverlayFile(e)}
      />

      {/* Upload Custom Frame Overlay */}
      <section>
        <div className="mb-2 flex items-center gap-2">
          <ImagePlus className="h-4 w-4 text-[#2BD9C8]" aria-hidden="true" />
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider">
            Overlay Frame Kustom
          </h2>
        </div>

        <button
          type="button"
          disabled={isLoadingOverlay}
          onClick={() => overlayInputRef.current?.click()}
          className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[var(--border-ink)] bg-[#2BD9C8] px-3 py-2.5 font-mono text-xs font-bold uppercase text-[#14111F] transition-transform hover:-translate-y-0.5 disabled:opacity-50"
        >
          <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {isLoadingOverlay ? "Memvalidasi..." : "Upload PNG / JPG / WEBP"}
          </span>
        </button>
        <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
          Maksimal 5 MB · Diproses 100% lokal di browser.
        </p>

        {overlayError && (
          <p
            role="alert"
            className="mt-2 rounded-xl border-2 border-[#14111F] bg-[#FF7A2F] px-3 py-2 text-xs font-bold text-[#14111F]"
          >
            {overlayError}
          </p>
        )}
      </section>

      {/* Add Text Presets */}
      <section>
        <div className="mb-2.5 flex items-center gap-2">
          <Type className="h-4 w-4 text-[#6C4DFF] dark:text-[#C6F432]" aria-hidden="true" />
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider">
            Tambah Teks
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
          <button
            type="button"
            onClick={() =>
              addTextElement(layoutId, {
                text: "JUDUL KOLASE",
                fontFamily: "Bricolage Grotesque",
                fontSize: 64,
                fontStyle: "bold",
              })
            }
            className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-3 py-2 text-left transition-transform hover:-translate-y-0.5"
          >
            <span className="font-display text-base font-extrabold">
              Judul Besar
            </span>
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              + Teks
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              addTextElement(layoutId, {
                text: "Edisi Terbatas",
                fontFamily: "Instrument Serif",
                fontSize: 54,
                fontStyle: "italic",
              })
            }
            className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-3 py-2 text-left transition-transform hover:-translate-y-0.5"
          >
            <span className="font-serif text-lg italic">Aksen Serif</span>
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              + Teks
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              addTextElement(layoutId, {
                text: "JAKARTA · 2026",
                fontFamily: "Space Mono",
                fontSize: 28,
                fontStyle: "bold",
              })
            }
            className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-3 py-2 text-left transition-transform hover:-translate-y-0.5"
          >
            <span className="font-mono text-xs font-bold uppercase">
              Cap Tanggal / Mono
            </span>
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              + Teks
            </span>
          </button>
        </div>
      </section>

      {/* Hand-drawn SVG Stickers */}
      <section>
        <div className="mb-2.5 flex items-center gap-2">
          <Sticker className="h-4 w-4 text-[#FF7A2F]" aria-hidden="true" />
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider">
            Stiker Ilustrasi ({SVG_STICKERS.length})
          </h2>
        </div>
        <div className="grid grid-cols-4 gap-2 lg:grid-cols-2">
          {SVG_STICKERS.map((sticker) => (
            <button
              key={sticker.id}
              type="button"
              onClick={() =>
                addStickerElement(layoutId, {
                  stickerSrc: sticker.src,
                  label: sticker.label,
                })
              }
              title={`Tambah stiker ${sticker.label}`}
              aria-label={`Tambah stiker ${sticker.label}`}
              className="flex min-h-[62px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] p-2 transition-transform hover:-translate-y-0.5"
            >
              <Image
                src={sticker.src}
                alt={sticker.label}
                width={36}
                height={36}
                className="h-8 w-8 object-contain"
              />
              <span className="w-full truncate text-center font-mono text-[9px] font-bold uppercase">
                {sticker.label.split(" ")[0]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Emoji Stickers */}
      <section>
        <div className="mb-2.5 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#2BD9C8]" aria-hidden="true" />
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider">
            Stiker Emoji
          </h2>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {EMOJI_STICKERS.map((item) => (
            <button
              key={item.emoji}
              type="button"
              onClick={() =>
                addStickerElement(layoutId, {
                  emoji: item.emoji,
                  label: item.label,
                })
              }
              title={`Tambah emoji ${item.label}`}
              aria-label={`Tambah emoji ${item.label}`}
              className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] text-xl transition-transform hover:-translate-y-0.5"
            >
              {item.emoji}
            </button>
          ))}
        </div>
      </section>

      {/* Basic Shapes */}
      <section>
        <div className="mb-2.5 flex items-center gap-2">
          <Shapes className="h-4 w-4 text-[#6C4DFF] dark:text-[#C6F432]" aria-hidden="true" />
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider">
            Bentuk Dasar
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {SHAPE_PRESETS.map((shape) => (
            <button
              key={shape.kind}
              type="button"
              onClick={() =>
                addShapeElement(layoutId, {
                  shapeKind: shape.kind,
                  fill: shape.defaultColor,
                })
              }
              className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-3 py-2 font-mono text-xs font-bold uppercase transition-transform hover:-translate-y-0.5"
            >
              <span
                aria-hidden="true"
                className="h-4 w-4 shrink-0 rounded-sm border border-[#14111F]"
                style={{
                  backgroundColor: shape.defaultColor,
                  borderRadius:
                    shape.kind === "circle" || shape.kind === "pill"
                      ? "9999px"
                      : "3px",
                }}
              />
              <span className="truncate">{shape.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* All 8 Built-in Templates */}
      <section className="border-t border-[var(--border-ink)]/20 pt-4">
        <h2 className="mb-2.5 font-mono text-xs font-bold uppercase tracking-wider">
          Template Bawaan ({TEMPLATE_LIST.length})
        </h2>
        <div className="flex flex-col gap-2">
          {TEMPLATE_LIST.map((tpl) => {
            const isSelected =
              currentTemplateId === tpl.id ||
              (currentTemplateId === "custom" && selectedTemplate === tpl.id);
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl.id)}
                className={`flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border-2 border-[var(--border-ink)] px-3 py-2 text-left transition-transform hover:-translate-y-0.5 ${
                  currentTemplateId === tpl.id
                    ? "bg-[#C6F432] text-[#14111F]"
                    : "bg-[var(--bg-surface-alt)]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-7 w-7 shrink-0 rounded-md border border-[#14111F]"
                  style={{
                    background: tpl.style.backgroundGradient
                      ? `linear-gradient(135deg, ${tpl.style.backgroundGradient.join(", ")})`
                      : tpl.style.backgroundColor,
                  }}
                />
                <div className="min-w-0 flex-1">
                  <span className="block truncate font-display text-sm font-extrabold">
                    {tpl.name}
                  </span>
                  <span
                    className={`block truncate text-[10px] ${
                      currentTemplateId === tpl.id
                        ? "text-[#14111F]/75"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    {tpl.tagline}
                  </span>
                </div>
                {isSelected && currentTemplateId === tpl.id && (
                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
