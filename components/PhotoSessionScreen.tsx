"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  FlipHorizontal2,
  ImagePlus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  SwitchCamera,
  Trash2,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCamera } from "@/hooks/useCamera";
import { captureVideoFrame, readLocalPhotoFile } from "@/lib/capture";
import { LAYOUTS } from "@/lib/layouts";
import { playCountdownTick, playShutterSound } from "@/lib/sound";
import { usePhotoboothStore } from "@/lib/store";
import type { CountdownDuration } from "@/types/photobooth";

interface PhotoSessionScreenProps {
  onBackToLayout: () => void;
  onContinueToStudio: () => void;
}

const COUNTDOWN_OPTIONS: CountdownDuration[] = [3, 5, 10];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function PhotoSessionScreen({
  onBackToLayout,
  onContinueToStudio,
}: PhotoSessionScreenProps) {
  const selectedLayout = usePhotoboothStore((s) => s.selectedLayout);
  const countdownSeconds = usePhotoboothStore((s) => s.countdownSeconds);
  const soundEnabled = usePhotoboothStore((s) => s.soundEnabled);
  const photos = usePhotoboothStore((s) => s.photos);
  const setCountdownSeconds = usePhotoboothStore((s) => s.setCountdownSeconds);
  const setSoundEnabled = usePhotoboothStore((s) => s.setSoundEnabled);
  const setSlotPhoto = usePhotoboothStore((s) => s.setSlotPhoto);
  const clearSlotPhoto = usePhotoboothStore((s) => s.clearSlotPhoto);
  const clearAllPhotos = usePhotoboothStore((s) => s.clearAllPhotos);

  const layout = LAYOUTS[selectedLayout];
  const filledCount = photos.filter(Boolean).length;
  const allFilled = filledCount === layout.slotCount;

  const {
    videoRef,
    bindVideoElement,
    status,
    error,
    facingMode,
    isMirrored,
    devices,
    activeDeviceId,
    startCamera,
    stopCamera,
    switchCamera,
    selectDevice,
    toggleMirror,
  } = useCamera();

  const [galleryMode, setGalleryMode] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Active photo session state
  const [isCapturing, setIsCapturing] = useState(false);
  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);
  const [countdownDisplay, setCountdownDisplay] = useState<number | null>(null);
  const [sessionHint, setSessionHint] = useState<string | null>(null);
  const [flashVisible, setFlashVisible] = useState(false);

  // Cancellation & live refs for async countdown sequence
  const sessionTokenRef = useRef(0);
  const isMirroredRef = useRef(isMirrored);
  const soundEnabledRef = useRef(soundEnabled);
  const statusRef = useRef(status);
  const batchFileInputRef = useRef<HTMLInputElement | null>(null);
  const slotFileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetSlotRef = useRef<number>(0);

  useEffect(() => {
    isMirroredRef.current = isMirrored;
  }, [isMirrored]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const cancelCaptureSession = useCallback(() => {
    sessionTokenRef.current += 1;
    setIsCapturing(false);
    setActiveSlotIndex(null);
    setCountdownDisplay(null);
    setSessionHint(null);
  }, []);

  // Start camera on entry unless in gallery mode or already all filled
  useEffect(() => {
    if (!galleryMode && !allFilled) {
      void startCamera();
    }
    return () => {
      cancelCaptureSession();
      stopCamera();
    };
    // Intentionally run on galleryMode change and unmount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [galleryMode]);

  const triggerFlashAndShutter = useCallback(() => {
    if (soundEnabledRef.current) {
      playShutterSound();
    }
    setFlashVisible(true);
    window.setTimeout(() => {
      setFlashVisible(false);
    }, 240);
  }, []);

  const waitForCameraReady = useCallback(async (token: number): Promise<boolean> => {
    if (statusRef.current === "ready" && videoRef.current?.videoWidth) {
      return true;
    }
    setGalleryMode(false);
    await startCamera();

    // Poll briefly (max 4s) for videoWidth to populate on mobile browsers
    const deadline = Date.now() + 4000;
    while (Date.now() < deadline) {
      if (sessionTokenRef.current !== token) return false;
      if (statusRef.current === "ready" && videoRef.current?.videoWidth) {
        return true;
      }
      if (statusRef.current === "error") return false;
      await sleep(100);
    }
    return Boolean(videoRef.current?.videoWidth);
  }, [startCamera, videoRef]);

  const runCaptureSequence = useCallback(
    async (slotIndices: number[]) => {
      if (slotIndices.length === 0) return;

      const token = ++sessionTokenRef.current;
      setIsCapturing(true);
      setUploadError(null);
      setSessionHint("Menyiapkan kamera...");

      const ready = await waitForCameraReady(token);
      if (!ready || sessionTokenRef.current !== token) {
        setIsCapturing(false);
        setSessionHint(null);
        return;
      }

      for (let i = 0; i < slotIndices.length; i++) {
        if (sessionTokenRef.current !== token) return;

        const targetSlot = slotIndices[i];
        setActiveSlotIndex(targetSlot);
        setSessionHint(
          `Foto ${targetSlot + 1} dari ${layout.slotCount} — Siapkan pose!`
        );

        for (let sec: number = countdownSeconds; sec >= 1; sec--) {
          if (sessionTokenRef.current !== token) return;
          setCountdownDisplay(sec);
          if (soundEnabledRef.current) {
            playCountdownTick(sec === 1);
          }
          await sleep(1000);
        }

        if (sessionTokenRef.current !== token) return;
        setCountdownDisplay(null);

        const video = videoRef.current;
        if (video) {
          triggerFlashAndShutter();
          const result = captureVideoFrame(video, isMirroredRef.current);
          if (result) {
            setSlotPhoto(targetSlot, {
              id: `cam-${targetSlot}-${Date.now()}`,
              slotIndex: targetSlot,
              dataUrl: result.dataUrl,
              source: "camera",
              width: result.width,
              height: result.height,
              mirrored: isMirroredRef.current,
              createdAt: Date.now(),
            });
          }
        }

        if (i < slotIndices.length - 1) {
          setSessionHint("Bagus! Siapkan pose berikutnya...");
          await sleep(750);
        }
      }

      if (sessionTokenRef.current !== token) return;

      setIsCapturing(false);
      setActiveSlotIndex(null);
      setCountdownDisplay(null);
      setSessionHint(null);

      // Check if all slots are now filled; if so, stop camera stream per privacy spec
      const latestPhotos = usePhotoboothStore.getState().photos;
      const nowAllFilled = latestPhotos.every(Boolean);
      if (nowAllFilled) {
        stopCamera();
      }
    },
    [
      countdownSeconds,
      layout.slotCount,
      setSlotPhoto,
      stopCamera,
      triggerFlashAndShutter,
      videoRef,
      waitForCameraReady,
    ]
  );

  const handleStartAutoSession = () => {
    const emptyIndices = photos
      .map((p, idx) => (p === null ? idx : -1))
      .filter((idx) => idx !== -1);

    if (emptyIndices.length === 0) {
      // Restart all slots cleanly
      clearAllPhotos();
      const allIndices = Array.from({ length: layout.slotCount }, (_, i) => i);
      void runCaptureSequence(allIndices);
      return;
    }

    void runCaptureSequence(emptyIndices);
  };

  const handleRetakeSingleSlot = (slotIdx: number) => {
    void runCaptureSequence([slotIdx]);
  };

  const handleInstantSnap = () => {
    const video = videoRef.current;
    if (!video || status !== "ready") return;
    const firstEmpty = photos.findIndex((p) => p === null);
    const targetSlot = firstEmpty !== -1 ? firstEmpty : 0;

    triggerFlashAndShutter();
    const result = captureVideoFrame(video, isMirrored);
    if (!result) return;

    setSlotPhoto(targetSlot, {
      id: `cam-${targetSlot}-${Date.now()}`,
      slotIndex: targetSlot,
      dataUrl: result.dataUrl,
      source: "camera",
      width: result.width,
      height: result.height,
      mirrored: isMirrored,
      createdAt: Date.now(),
    });

    const updated = usePhotoboothStore.getState().photos;
    if (updated.every(Boolean)) {
      stopCamera();
    }
  };

  const handleOpenBatchGallery = () => {
    batchFileInputRef.current?.click();
  };

  const handleOpenSlotGallery = (slotIdx: number) => {
    uploadTargetSlotRef.current = slotIdx;
    slotFileInputRef.current?.click();
  };

  const handleBatchUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    cancelCaptureSession();
    setIsUploading(true);
    setUploadError(null);

    try {
      const currentPhotos = [...usePhotoboothStore.getState().photos];
      const emptyIndices = currentPhotos
        .map((p, i) => (p === null ? i : -1))
        .filter((i) => i !== -1);

      const targetIndices =
        emptyIndices.length > 0
          ? emptyIndices
          : Array.from({ length: layout.slotCount }, (_, i) => i);

      let rejected = 0;
      let cursor = 0;

      for (const file of Array.from(files)) {
        if (cursor >= targetIndices.length) break;
        try {
          const decoded = await readLocalPhotoFile(file);
          const slotIdx = targetIndices[cursor];
          setSlotPhoto(slotIdx, {
            id: `up-${slotIdx}-${Date.now()}-${cursor}`,
            slotIndex: slotIdx,
            dataUrl: decoded.dataUrl,
            source: "upload",
            width: decoded.width,
            height: decoded.height,
            mirrored: false,
            createdAt: Date.now(),
          });
          cursor += 1;
        } catch {
          rejected += 1;
        }
      }

      if (rejected > 0) {
        setUploadError(
          `${rejected} file dilewati. Pastikan formatnya JPG, PNG, atau WEBP.`
        );
      }

      if (cursor > 0) {
        stopCamera();
        setGalleryMode(true);
      }
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleSingleSlotUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const targetSlot = uploadTargetSlotRef.current;
    setIsUploading(true);
    setUploadError(null);

    try {
      const decoded = await readLocalPhotoFile(file);
      setSlotPhoto(targetSlot, {
        id: `up-${targetSlot}-${Date.now()}`,
        slotIndex: targetSlot,
        dataUrl: decoded.dataUrl,
        source: "upload",
        width: decoded.width,
        height: decoded.height,
        mirrored: false,
        createdAt: Date.now(),
      });

      const updated = usePhotoboothStore.getState().photos;
      if (updated.every(Boolean)) {
        stopCamera();
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Gagal memuat foto dari galeri."
      );
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleBack = () => {
    cancelCaptureSession();
    stopCamera();
    onBackToLayout();
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Hidden File Inputs (100% Local Processing) */}
      <input
        ref={batchFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        aria-label="Unggah beberapa foto dari galeri"
        onChange={(e) => void handleBatchUpload(e)}
      />
      <input
        ref={slotFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Unggah satu foto untuk slot terpilih"
        onChange={(e) => void handleSingleSlotUpload(e)}
      />

      {/* Top Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider shadow-[3px_3px_0px_var(--border-ink)] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Ganti Layout</span>
          </button>

          <span className="rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-3 py-2 font-mono text-xs font-bold uppercase">
            {layout.name} ({filledCount}/{layout.slotCount})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Countdown Selector */}
          <div
            role="group"
            aria-label="Durasi hitung mundur"
            className="inline-flex items-center rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] p-1"
          >
            <span className="px-2 font-mono text-[11px] font-bold uppercase text-[var(--text-muted)]">
              Timer:
            </span>
            {COUNTDOWN_OPTIONS.map((sec) => {
              const active = countdownSeconds === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  disabled={isCapturing}
                  onClick={() => setCountdownSeconds(sec)}
                  className={`min-h-[36px] min-w-[42px] cursor-pointer rounded-lg px-2.5 font-mono text-xs font-bold transition-colors disabled:opacity-50 ${
                    active
                      ? "bg-[#C6F432] text-[#14111F] border border-[#14111F]"
                      : "hover:bg-[var(--bg-surface-alt)]"
                  }`}
                >
                  {sec}d
                </button>
              );
            })}
          </div>

          {/* Shutter Sound Toggle */}
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            aria-pressed={soundEnabled}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono text-xs font-bold uppercase"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#6C4DFF] dark:text-[#C6F432]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              Suara {soundEnabled ? "ON" : "OFF"}
            </span>
          </button>
        </div>
      </div>

      {/* Main Split Studio */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left/Center: Viewfinder & Capture Controls */}
        <div className="lg:col-span-7 xl:col-span-8">
          <div className="kolase-card-lg overflow-hidden rounded-3xl p-3 sm:p-4">
            {/* Status Header */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`h-3 w-3 rounded-full border border-[var(--border-ink)] ${
                    galleryMode
                      ? "bg-[#2BD9C8]"
                      : status === "ready"
                      ? "bg-[#C6F432]"
                      : status === "error"
                      ? "bg-[#FF7A2F]"
                      : "bg-[#6C4DFF]"
                  }`}
                />
                <span className="font-mono text-xs font-bold uppercase tracking-wider">
                  {isCapturing && activeSlotIndex !== null
                    ? `SESI BERJALAN · SLOT ${activeSlotIndex + 1}/${layout.slotCount}`
                    : galleryMode
                    ? "MODE UNGGAH GALERI"
                    : status === "ready"
                    ? facingMode === "user"
                      ? "KAMERA DEPAN · SIAP"
                      : "KAMERA BELAKANG · SIAP"
                    : status === "requesting"
                    ? "MEMINTA IZIN KAMERA..."
                    : status === "error"
                    ? "KAMERA TERKENDALA"
                    : "KAMERA NONAKTIF (HEMAT BATERAI)"}
                </span>
              </div>

              {!galleryMode && (
                <span className="rounded-lg border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-2.5 py-1 font-mono text-[11px] font-bold uppercase">
                  CERMIN: {isMirrored ? "ON" : "OFF"}
                </span>
              )}
            </div>

            {/* Clean Neutral Viewfinder Container */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border-2 border-[var(--border-ink)] bg-[#14111F] text-[#F6F0E4]">
              {galleryMode ? (
                <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#F6F0E4] bg-[#2BD9C8] text-[#14111F]">
                    <ImagePlus className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-2xl font-extrabold">
                    Mode Unggah Galeri Aktif
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-[#CBC3DC]">
                    Pilih beberapa foto sekaligus untuk mengisi slot kosong, atau
                    klik tombol unggah pada tiap slot di samping.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleOpenBatchGallery}
                      disabled={isUploading}
                      className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#14111F] bg-[#C6F432] px-5 py-2.5 font-display text-sm font-extrabold text-[#14111F]"
                    >
                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {isUploading ? "Memuat..." : "Pilih Foto dari Galeri"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setGalleryMode(false);
                        void startCamera();
                      }}
                      className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#F6F0E4] bg-[#6C4DFF] px-5 py-2.5 font-display text-sm font-extrabold text-[#F6F0E4]"
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      <span>Gunakan Kamera</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <video
                    ref={bindVideoElement}
                    autoPlay
                    playsInline
                    muted
                    className={`h-full w-full object-cover transition-transform duration-200 ${
                      isMirrored ? "-scale-x-100" : "scale-x-100"
                    } ${status === "ready" ? "opacity-100" : "opacity-0"}`}
                  />

                  {/* White Shutter Flash Effect */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 z-30 bg-white transition-opacity duration-200 ${
                      flashVisible ? "opacity-95" : "opacity-0"
                    }`}
                  />

                  {/* Countdown Overlay */}
                  {isCapturing && countdownDisplay !== null && (
                    <div
                      aria-live="assertive"
                      className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#14111F]/35"
                    >
                      <span className="font-display text-8xl font-extrabold text-[#C6F432] drop-shadow-[4px_4px_0px_#14111F] sm:text-9xl">
                        {countdownDisplay}
                      </span>
                      {sessionHint && (
                        <span className="mt-3 rounded-full border-2 border-[#14111F] bg-[#F6F0E4] px-4 py-1 font-mono text-xs font-bold uppercase text-[#14111F]">
                          {sessionHint}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Between-shot Hint Overlay */}
                  {isCapturing && countdownDisplay === null && sessionHint && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center px-4">
                      <span className="rounded-full border-2 border-[#14111F] bg-[#2BD9C8] px-4 py-1.5 font-mono text-xs font-bold uppercase text-[#14111F]">
                        {sessionHint}
                      </span>
                    </div>
                  )}

                  {/* Requesting Permission */}
                  {status === "requesting" && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#C6F432] bg-[#6C4DFF] text-[#F6F0E4]">
                        <Camera className="h-7 w-7 animate-pulse" aria-hidden="true" />
                      </div>
                      <h2 className="font-display text-xl font-extrabold">
                        Meminta Izin Kamera...
                      </h2>
                      <p className="max-w-md text-sm text-[#CBC3DC]">
                        Izinkan akses kamera pada popup browser. Semua gambar
                        hanya diproses di perangkatmu.
                      </p>
                    </div>
                  )}

                  {/* Idle / Camera Stopped */}
                  {status === "idle" && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#F6F0E4] bg-[#1D182C]">
                        <VideoOff className="h-7 w-7 text-[#2BD9C8]" aria-hidden="true" />
                      </div>
                      <div>
                        <h2 className="font-display text-xl font-extrabold">
                          {allFilled
                            ? "Sesi Foto Selesai · Kamera Dimatikan"
                            : "Kamera Nonaktif"}
                        </h2>
                        <p className="mt-1 max-w-md text-sm text-[#CBC3DC]">
                          {allFilled
                            ? "Stream kamera otomatis dimatikan (track.stop()). Kamu masih bisa mengulang slot mana pun atau mengganti dari galeri."
                            : "Kamera dalam keadaan mati."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void startCamera()}
                        className="kolase-btn-lime inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl px-6 py-3 font-display text-base font-extrabold"
                      >
                        <Video className="h-5 w-5" aria-hidden="true" />
                        <span>Nyalakan Kamera Lagi</span>
                      </button>
                    </div>
                  )}

                  {/* Error Overlay */}
                  {status === "error" && error && (
                    <div
                      role="alert"
                      className="absolute inset-0 flex flex-col justify-between overflow-y-auto bg-[#14111F] p-5 sm:p-7"
                    >
                      <div>
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full border-2 border-[#14111F] bg-[#FF7A2F] px-3 py-1 font-mono text-xs font-bold uppercase text-[#14111F]">
                          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                          <span>{error.code}</span>
                        </div>
                        <h2 className="font-display text-2xl font-extrabold text-[#F6F0E4]">
                          {error.title}
                        </h2>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#CBC3DC]">
                          {error.description}
                        </p>

                        <div className="mt-4 rounded-2xl border-2 border-[#F6F0E4]/25 bg-[#1D182C] p-4">
                          <p className="mb-2 font-mono text-xs font-bold uppercase tracking-wider text-[#C6F432]">
                            Langkah Penyelesaian:
                          </p>
                          <ol className="list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-[#F6F0E4] sm:text-sm">
                            {error.steps.map((step, i) => (
                              <li key={i}>{step}</li>
                            ))}
                          </ol>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => void startCamera()}
                          className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#14111F] bg-[#C6F432] px-5 py-2.5 font-display text-sm font-extrabold text-[#14111F]"
                        >
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                          <span>Coba Lagi</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleOpenBatchGallery}
                          className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[#F6F0E4] bg-[#2BD9C8] px-5 py-2.5 font-display text-sm font-extrabold text-[#14111F]"
                        >
                          <ImagePlus className="h-4 w-4" aria-hidden="true" />
                          <span>Unggah Foto dari Galeri</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Primary Camera Action Bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {isCapturing ? (
                  <button
                    type="button"
                    onClick={cancelCaptureSession}
                    className="inline-flex min-h-[52px] cursor-pointer items-center gap-2 rounded-2xl border-2 border-[var(--border-ink)] bg-[#FF7A2F] px-6 py-3 font-display text-base font-extrabold text-[#14111F] shadow-[3px_3px_0px_var(--border-ink)]"
                  >
                    <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>Hentikan Hitung Mundur</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartAutoSession}
                    disabled={status === "requesting"}
                    className="kolase-btn-lime inline-flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-2xl px-6 py-3 font-display text-base font-extrabold disabled:opacity-50"
                  >
                    <Camera className="h-5 w-5" aria-hidden="true" />
                    <span>
                      {allFilled
                        ? "Ulang Semua & Jepret"
                        : filledCount > 0
                        ? `Jepret ${layout.slotCount - filledCount} Sisa Slot (${countdownSeconds}d)`
                        : `Mulai Sesi Foto (${countdownSeconds}d)`}
                    </span>
                  </button>
                )}

                {status === "ready" && !galleryMode && !isCapturing && !allFilled && (
                  <button
                    type="button"
                    onClick={handleInstantSnap}
                    className="inline-flex min-h-[52px] cursor-pointer items-center gap-2 rounded-2xl border-2 border-[var(--border-ink)] bg-[#6C4DFF] px-4 py-3 font-display text-sm font-bold text-[#F6F0E4] shadow-[3px_3px_0px_var(--border-ink)]"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Jepret Langsung</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!galleryMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => void switchCamera()}
                      disabled={isCapturing || status === "requesting"}
                      aria-label="Ganti kamera depan atau belakang"
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-3.5 py-2 font-mono text-xs font-bold uppercase disabled:opacity-50"
                    >
                      <SwitchCamera className="h-4 w-4" aria-hidden="true" />
                      <span className="hidden sm:inline">Ganti</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleMirror}
                      disabled={isCapturing}
                      aria-pressed={isMirrored}
                      aria-label="Toggle mode cermin"
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-3.5 py-2 font-mono text-xs font-bold uppercase disabled:opacity-50"
                    >
                      <FlipHorizontal2 className="h-4 w-4" aria-hidden="true" />
                      <span className="hidden sm:inline">Cermin</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleOpenBatchGallery}
                  disabled={isCapturing || isUploading}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border-2 border-[var(--border-ink)] bg-[#2BD9C8] px-3.5 py-2 font-mono text-xs font-bold uppercase text-[#14111F] disabled:opacity-50"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>Unggah Galeri</span>
                </button>
              </div>
            </div>

            {devices.length > 1 && !galleryMode && (
              <div className="mt-3">
                <label className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-bold uppercase text-[var(--text-muted)]">
                    Perangkat Kamera:
                  </span>
                  <select
                    value={activeDeviceId ?? ""}
                    disabled={isCapturing}
                    onChange={(e) => void selectDevice(e.target.value)}
                    className="min-h-[40px] rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium"
                  >
                    {devices.map((device) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {uploadError && (
              <p
                role="status"
                className="mt-3 rounded-xl border-2 border-[var(--border-ink)] bg-[#FF7A2F] px-3.5 py-2 text-xs font-bold text-[#14111F]"
              >
                {uploadError}
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Per-Slot Filmstrip & Retake Controls */}
        <aside className="flex flex-col gap-4 lg:col-span-5 xl:col-span-4">
          <div className="kolase-card rounded-3xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#6C4DFF] dark:text-[#2BD9C8]">
                  SLOT FOTO · {layout.name}
                </span>
                <h2 className="font-display text-xl font-extrabold">
                  Hasil Jepretan ({filledCount}/{layout.slotCount})
                </h2>
              </div>

              {filledCount > 0 && !isCapturing && (
                <button
                  type="button"
                  onClick={() => {
                    clearAllPhotos();
                    if (!galleryMode) void startCamera();
                  }}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface-alt)] px-3 py-1.5 font-mono text-[11px] font-bold uppercase"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {photos.map((photo, idx) => {
                const isSlotActive = isCapturing && activeSlotIndex === idx;
                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-3 rounded-2xl border-2 border-[var(--border-ink)] p-2.5 transition-colors ${
                      isSlotActive
                        ? "bg-[#C6F432]/25 ring-2 ring-[#C6F432]"
                        : "bg-[var(--bg-surface-alt)]"
                    }`}
                  >
                    {/* Slot Thumbnail */}
                    <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 border-[var(--border-ink)] bg-[#14111F]">
                      {photo ? (
                        <Image
                          src={photo.dataUrl}
                          alt={`Foto slot ${idx + 1}`}
                          fill
                          unoptimized
                          sizes="96px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center text-[#CBC3DC]">
                          <span className="font-mono text-xs font-bold">
                            #{idx + 1}
                          </span>
                          <span className="font-mono text-[10px] uppercase opacity-75">
                            Kosong
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Slot Actions */}
                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-xs font-bold uppercase">
                          Slot {idx + 1}
                        </span>
                        {photo && (
                          <span className="rounded bg-[#2BD9C8] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#14111F]">
                            {photo.source === "camera" ? "KAMERA" : "GALERI"}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={isCapturing}
                          onClick={() => handleRetakeSingleSlot(idx)}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] font-bold uppercase disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{photo ? "Ulang" : "Jepret"}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isCapturing || isUploading}
                          onClick={() => handleOpenSlotGallery(idx)}
                          aria-label={`Unggah foto untuk slot ${idx + 1}`}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] font-bold uppercase disabled:opacity-50"
                        >
                          <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Unggah</span>
                        </button>

                        {photo && (
                          <button
                            type="button"
                            disabled={isCapturing}
                            onClick={() => clearSlotPhoto(idx)}
                            aria-label={`Hapus foto slot ${idx + 1}`}
                            className="inline-flex min-h-[38px] min-w-[38px] cursor-pointer items-center justify-center rounded-lg border-2 border-[var(--border-ink)] bg-[#FF7A2F] text-[#14111F] disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Completion & Proceed to Frame Studio */}
          {allFilled ? (
            <div className="kolase-card rounded-3xl bg-[#2BD9C8] p-4 text-[#14111F]">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
                <div className="flex-1">
                  <p className="font-display text-lg font-extrabold">
                    Semua {layout.slotCount} foto siap!
                  </p>
                  <p className="mt-1 text-xs leading-relaxed">
                    Kamera dimatikan otomatis (<code>track.stop()</code>).
                    Lanjut pilih template frame dan unduh PNG resolusi tinggi.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      cancelCaptureSession();
                      stopCamera();
                      onContinueToStudio();
                    }}
                    className="kolase-btn-lime mt-3 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-display text-base font-extrabold"
                  >
                    <span>Pilih Frame &amp; Unduh</span>
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-dashed border-[var(--border-ink)] bg-[var(--bg-surface-alt)] p-4">
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#6C4DFF] dark:text-[#C6F432]"
                  aria-hidden="true"
                />
                <div className="flex-1">
                  <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                    Semua jepretan dan foto unggahan hanya disimpan di memori
                    browser dan langsung hilang saat tab ditutup.
                  </p>
                  {filledCount > 0 && (
                    <button
                      type="button"
                      disabled={isCapturing}
                      onClick={() => {
                        cancelCaptureSession();
                        stopCamera();
                        onContinueToStudio();
                      }}
                      className="mt-3 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs font-bold uppercase disabled:opacity-50"
                    >
                      <span>Lanjut ke Frame ({filledCount}/{layout.slotCount})</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
