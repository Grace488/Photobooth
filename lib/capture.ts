"use client";

export interface CaptureResult {
  dataUrl: string;
  width: number;
  height: number;
}

/**
 * Captures the current frame from a live HTMLVideoElement into a JPEG data URL
 * entirely on-device. Applies horizontal mirror flip when `mirrored` is true
 * so the captured image matches the user's mirrored preview.
 */
export function captureVideoFrame(
  video: HTMLVideoElement,
  mirrored: boolean
): CaptureResult | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const canvas = document.createElement("canvas");
  canvas.width = vw;
  canvas.height = vh;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.save();
  if (mirrored) {
    ctx.translate(vw, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0, vw, vh);
  ctx.restore();

  const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
  return {
    dataUrl,
    width: vw,
    height: vh,
  };
}

const ALLOWED_UPLOAD_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_DIMENSION = 2200;

/**
 * Reads a local image File and normalizes orientation & max size on-device
 * so mobile high-MP photos remain fast in the canvas editor without touching any server.
 */
export async function readLocalPhotoFile(file: File): Promise<CaptureResult> {
  if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
    throw new Error("Format file tidak didukung. Pilih JPG, PNG, atau WEBP.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => resolve(image);
      image.onerror = () =>
        reject(new Error("Gagal membaca gambar. File mungkin rusak."));
      image.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      throw new Error("Dimensi gambar tidak valid.");
    }

    const scale = Math.min(1, MAX_DIMENSION / Math.max(srcW, srcH));
    const targetW = Math.round(srcW * scale);
    const targetH = Math.round(srcH * scale);

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas browser tidak tersedia.");
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
    const dataUrl =
      mime === "image/png"
        ? canvas.toDataURL("image/png")
        : canvas.toDataURL("image/jpeg", 0.92);

    return {
      dataUrl,
      width: targetW,
      height: targetH,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
