import { LAYOUTS } from "@/lib/layouts";
import { TEMPLATES } from "@/lib/templates";
import type {
  CanvasElement,
  EditorDocument,
  ElementFontFamily,
  FrameDesignJson,
  FrameStyleConfig,
  LayoutId,
  ShapeKind,
  TemplateId,
} from "@/types/photobooth";

export const MAX_OVERLAY_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_OVERLAY_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const VALID_LAYOUTS = new Set<LayoutId>([
  "strip-2",
  "strip-3",
  "strip-4",
  "grid-2x2",
  "polaroid",
]);

const VALID_FONTS = new Set<ElementFontFamily>([
  "Bricolage Grotesque",
  "Instrument Serif",
  "DM Sans",
  "Space Mono",
  "Georgia",
  "Courier New",
]);

const VALID_SHAPES = new Set<ShapeKind>([
  "rect",
  "circle",
  "pill",
  "star",
  "torn-strip",
]);

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function isFiniteNumber(val: unknown): val is number {
  return typeof val === "number" && Number.isFinite(val);
}

function isNonEmptyString(val: unknown): val is string {
  return typeof val === "string" && val.trim().length > 0;
}

function isSafeImageAssetSrc(src: unknown): src is string {
  if (typeof src !== "string") return false;
  if (src.startsWith("/stickers/")) return true;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(src)) {
    return true;
  }
  return false;
}

export async function readOverlayFrameFile(
  file: File
): Promise<{ src: string; label: string }> {
  if (!ALLOWED_OVERLAY_MIME.has(file.type)) {
    throw new Error(
      "Tipe file tidak valid. Unggah frame berformat PNG, JPG, atau WEBP."
    );
  }

  if (file.size > MAX_OVERLAY_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    throw new Error(
      `Ukuran file (${sizeMb} MB) melebihi batas maksimal 5 MB.`
    );
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Gagal membaca isi file overlay."));
      }
    };
    reader.onerror = () =>
      reject(new Error("Gagal membaca file overlay dari perangkat."));
    reader.readAsDataURL(file);
  });

  // Verify the image decodes cleanly in browser before adding to canvas
  await new Promise<void>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve();
    img.onerror = () =>
      reject(new Error("File gambar overlay rusak atau tidak dapat dibaca."));
    img.src = dataUrl;
  });

  const cleanName = file.name.replace(/\.[^.]+$/, "").slice(0, 28) || "Overlay Frame";
  return {
    src: dataUrl,
    label: cleanName,
  };
}

export function buildFrameDesignJson(
  layoutId: LayoutId,
  doc: EditorDocument
): FrameDesignJson {
  const layout = LAYOUTS[layoutId];
  return {
    schemaVersion: 1,
    name: doc.frameName.trim() || "Desain Studio Kolase",
    exportedAt: new Date().toISOString(),
    layout: layout.id,
    canvas: {
      width: layout.canvasWidth,
      height: layout.canvasHeight,
    },
    style: {
      backgroundColor: doc.style.backgroundColor,
      ...(doc.style.backgroundGradient
        ? { backgroundGradient: [...doc.style.backgroundGradient] }
        : {}),
      borderColor: doc.style.borderColor,
      borderWidth: doc.style.borderWidth,
      cornerRadius: doc.style.cornerRadius,
      slotBorderColor: doc.style.slotBorderColor,
      slotBorderWidth: doc.style.slotBorderWidth,
      slotCornerRadius: doc.style.slotCornerRadius,
    },
    slots: layout.slots.map((slot) => ({
      index: slot.index,
      x: slot.x,
      y: slot.y,
      width: slot.width,
      height: slot.height,
    })),
    elements: doc.elements.map((el) => ({ ...el })),
  };
}

export function triggerJsonDownload(design: FrameDesignJson): void {
  const jsonText = JSON.stringify(design, null, 2);
  const blob = new Blob([jsonText], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const safeSlug =
    design.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "frame";
  const filename = `studio-kolase-${design.layout}-${safeSlug}.json`;

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function validateStyle(raw: unknown): FrameStyleConfig | string {
  if (!isPlainObject(raw)) return "Properti 'style' tidak valid.";
  if (
    !isNonEmptyString(raw.backgroundColor) ||
    !isNonEmptyString(raw.borderColor) ||
    !isNonEmptyString(raw.slotBorderColor) ||
    !isFiniteNumber(raw.borderWidth) ||
    raw.borderWidth < 0 ||
    !isFiniteNumber(raw.cornerRadius) ||
    raw.cornerRadius < 0 ||
    !isFiniteNumber(raw.slotBorderWidth) ||
    raw.slotBorderWidth < 0 ||
    !isFiniteNumber(raw.slotCornerRadius) ||
    raw.slotCornerRadius < 0
  ) {
    return "Nilai warna atau dimensi pada 'style' frame tidak lengkap/valid.";
  }

  let backgroundGradient: string[] | undefined;
  if (raw.backgroundGradient !== undefined) {
    if (
      !Array.isArray(raw.backgroundGradient) ||
      raw.backgroundGradient.length < 2 ||
      !raw.backgroundGradient.every((c) => isNonEmptyString(c))
    ) {
      return "Properti 'style.backgroundGradient' harus berupa array minimal 2 warna.";
    }
    backgroundGradient = [...raw.backgroundGradient];
  }

  return {
    backgroundColor: raw.backgroundColor,
    backgroundGradient,
    borderColor: raw.borderColor,
    borderWidth: raw.borderWidth,
    cornerRadius: raw.cornerRadius,
    slotBorderColor: raw.slotBorderColor,
    slotBorderWidth: raw.slotBorderWidth,
    slotCornerRadius: raw.slotCornerRadius,
  };
}

function validateElement(raw: unknown, idx: number): CanvasElement | string {
  if (!isPlainObject(raw)) {
    return `Elemen #${idx + 1} bukan objek yang valid.`;
  }

  if (
    !isNonEmptyString(raw.id) ||
    !isFiniteNumber(raw.x) ||
    !isFiniteNumber(raw.y) ||
    !isFiniteNumber(raw.width) ||
    raw.width <= 0 ||
    !isFiniteNumber(raw.height) ||
    raw.height <= 0 ||
    !isFiniteNumber(raw.rotation) ||
    !isFiniteNumber(raw.zIndex) ||
    !isFiniteNumber(raw.opacity) ||
    raw.opacity < 0 ||
    raw.opacity > 1 ||
    typeof raw.visible !== "boolean"
  ) {
    return `Elemen #${idx + 1} memiliki posisi, ukuran, atau visibilitas tidak valid.`;
  }

  const base = {
    id: raw.id,
    x: raw.x,
    y: raw.y,
    width: raw.width,
    height: raw.height,
    rotation: raw.rotation,
    zIndex: raw.zIndex,
    opacity: raw.opacity,
    visible: raw.visible,
    locked: typeof raw.locked === "boolean" ? raw.locked : undefined,
  };

  if (raw.type === "text") {
    if (
      typeof raw.text !== "string" ||
      !isNonEmptyString(raw.fill) ||
      !isFiniteNumber(raw.fontSize) ||
      raw.fontSize <= 0
    ) {
      return `Elemen teks #${idx + 1} tidak memiliki isi/ukuran/warna yang valid.`;
    }
    const fontFamily: ElementFontFamily = VALID_FONTS.has(
      raw.fontFamily as ElementFontFamily
    )
      ? (raw.fontFamily as ElementFontFamily)
      : "DM Sans";
    const align =
      raw.align === "left" || raw.align === "center" || raw.align === "right"
        ? raw.align
        : "center";
    const fontStyle =
      raw.fontStyle === "normal" ||
      raw.fontStyle === "bold" ||
      raw.fontStyle === "italic" ||
      raw.fontStyle === "bold italic"
        ? raw.fontStyle
        : "bold";

    return {
      ...base,
      type: "text",
      text: raw.text,
      fontFamily,
      fontSize: raw.fontSize,
      fontStyle,
      fill: raw.fill,
      align,
      letterSpacing: isFiniteNumber(raw.letterSpacing)
        ? raw.letterSpacing
        : undefined,
    };
  }

  if (raw.type === "shape") {
    if (
      !VALID_SHAPES.has(raw.shapeKind as ShapeKind) ||
      !isNonEmptyString(raw.fill)
    ) {
      return `Elemen bentuk #${idx + 1} memiliki jenis atau warna tidak valid.`;
    }
    return {
      ...base,
      type: "shape",
      shapeKind: raw.shapeKind as ShapeKind,
      fill: raw.fill,
      stroke: isNonEmptyString(raw.stroke) ? raw.stroke : undefined,
      strokeWidth: isFiniteNumber(raw.strokeWidth)
        ? raw.strokeWidth
        : undefined,
      cornerRadius: isFiniteNumber(raw.cornerRadius)
        ? raw.cornerRadius
        : undefined,
    };
  }

  if (raw.type === "sticker") {
    const hasStickerSrc = raw.stickerSrc !== undefined;
    const hasEmoji = isNonEmptyString(raw.emoji);
    if (!hasStickerSrc && !hasEmoji) {
      return `Elemen stiker #${idx + 1} tidak memiliki sumber gambar maupun emoji.`;
    }
    if (hasStickerSrc && !isSafeImageAssetSrc(raw.stickerSrc)) {
      return `Sumber stiker pada elemen #${idx + 1} tidak diizinkan.`;
    }
    return {
      ...base,
      type: "sticker",
      stickerSrc: hasStickerSrc ? (raw.stickerSrc as string) : undefined,
      emoji: hasEmoji ? (raw.emoji as string) : undefined,
      label: isNonEmptyString(raw.label) ? raw.label : "Stiker",
    };
  }

  if (raw.type === "overlay") {
    if (!isSafeImageAssetSrc(raw.src)) {
      return `Sumber overlay gambar pada elemen #${idx + 1} tidak valid atau tidak aman.`;
    }
    return {
      ...base,
      type: "overlay",
      src: raw.src,
      label: isNonEmptyString(raw.label) ? raw.label : "Overlay Frame",
    };
  }

  return `Tipe elemen '${String(raw.type)}' pada elemen #${idx + 1} tidak dikenali.`;
}

export type ParseFrameJsonResult =
  | {
      ok: true;
      layoutId: LayoutId;
      doc: EditorDocument;
    }
  | {
      ok: false;
      error: string;
    };

export function parseAndValidateFrameJson(
  rawText: string
): ParseFrameJsonResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: "File JSON tidak valid (gagal mengurai sintaks JSON).",
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: "Struktur JSON harus berupa objek desain frame.",
    };
  }

  if (parsed.schemaVersion !== 1) {
    return {
      ok: false,
      error: `Versi skema '${String(parsed.schemaVersion)}' tidak didukung (harus schemaVersion: 1).`,
    };
  }

  if (!isNonEmptyString(parsed.name)) {
    return {
      ok: false,
      error: "Properti 'name' desain frame wajib diisi.",
    };
  }

  if (!VALID_LAYOUTS.has(parsed.layout as LayoutId)) {
    return {
      ok: false,
      error: `Layout '${String(parsed.layout)}' tidak dikenali.`,
    };
  }
  const layoutId = parsed.layout as LayoutId;

  if (
    !isPlainObject(parsed.canvas) ||
    !isFiniteNumber(parsed.canvas.width) ||
    parsed.canvas.width <= 0 ||
    !isFiniteNumber(parsed.canvas.height) ||
    parsed.canvas.height <= 0
  ) {
    return {
      ok: false,
      error: "Ukuran 'canvas' (width & height) tidak valid.",
    };
  }

  if (!Array.isArray(parsed.slots) || parsed.slots.length === 0) {
    return {
      ok: false,
      error: "Daftar 'slots' wajib berisi minimal 1 slot foto.",
    };
  }

  for (let i = 0; i < parsed.slots.length; i++) {
    const slot = parsed.slots[i];
    if (
      !isPlainObject(slot) ||
      !isFiniteNumber(slot.index) ||
      !isFiniteNumber(slot.x) ||
      !isFiniteNumber(slot.y) ||
      !isFiniteNumber(slot.width) ||
      slot.width <= 0 ||
      !isFiniteNumber(slot.height) ||
      slot.height <= 0
    ) {
      return {
        ok: false,
        error: `Konfigurasi slot #${i + 1} pada JSON tidak valid.`,
      };
    }
  }

  const styleResult = validateStyle(parsed.style);
  if (typeof styleResult === "string") {
    return { ok: false, error: styleResult };
  }

  if (!Array.isArray(parsed.elements)) {
    return {
      ok: false,
      error: "Properti 'elements' harus berupa array.",
    };
  }

  const elements: CanvasElement[] = [];
  for (let i = 0; i < parsed.elements.length; i++) {
    const elResult = validateElement(parsed.elements[i], i);
    if (typeof elResult === "string") {
      return { ok: false, error: elResult };
    }
    elements.push(elResult);
  }

  const frameName = parsed.name.trim();
  const matchingTpl = Object.values(TEMPLATES).find(
    (t) => t.name.toLowerCase() === frameName.toLowerCase()
  );
  const templateId: TemplateId | "custom" = matchingTpl
    ? matchingTpl.id
    : "custom";

  return {
    ok: true,
    layoutId,
    doc: {
      frameName,
      templateId,
      style: styleResult,
      elements,
    },
  };
}
