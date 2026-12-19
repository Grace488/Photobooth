"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CameraErrorCode,
  CameraErrorInfo,
  CameraFacingMode,
  VideoDeviceOption,
} from "@/types/photobooth";

export type CameraStatus = "idle" | "requesting" | "ready" | "error";

const CAMERA_ERROR_CATALOG: Record<CameraErrorCode, CameraErrorInfo> = {
  "permission-denied": {
    code: "permission-denied",
    title: "Izin Kamera Ditolak",
    description:
      "Browser memblokir akses ke kamera, jadi pratinjau langsung belum bisa ditampilkan.",
    steps: [
      "Klik ikon gembok atau pengaturan situs di sebelah kiri bilah alamat (URL) browser.",
      "Ubah izin Kamera dari 'Blokir' menjadi 'Izinkan'.",
      "Di iPhone/iPad (Safari): buka Pengaturan > Safari > Kamera dan pilih 'Izinkan' atau 'Tanya'.",
      "Setelah izin diubah, tekan tombol 'Coba Lagi' di bawah.",
    ],
  },
  "not-found": {
    code: "not-found",
    title: "Kamera Tidak Ditemukan",
    description:
      "Perangkat tidak mendeteksi kamera yang aktif atau webcam belum terhubung.",
    steps: [
      "Pastikan webcam eksternal sudah tercolok dengan benar atau penutup kamera tidak menonaktifkan perangkat.",
      "Periksa pengaturan privasi sistem operasi (Windows/macOS) untuk memastikan browser diizinkan mengakses kamera.",
      "Jika perangkat memang tidak memiliki kamera, gunakan mode alternatif 'Unggah Foto dari Galeri'.",
    ],
  },
  "in-use": {
    code: "in-use",
    title: "Kamera Sedang Dipakai Aplikasi Lain",
    description:
      "Kamera sedang digunakan oleh tab browser lain atau aplikasi video seperti Zoom, Meet, Discord, atau OBS.",
    steps: [
      "Tutup aplikasi lain atau tab browser lain yang sedang menggunakan kamera.",
      "Cabut dan pasang ulang webcam eksternal jika lampu indikatornya masih menyala.",
      "Tekan tombol 'Coba Lagi' setelah kamera bebas digunakan.",
    ],
  },
  overconstrained: {
    code: "overconstrained",
    title: "Resolusi Kamera Tidak Didukung",
    description:
      "Kamera tidak mendukung pengaturan orientasi atau resolusi yang diminta.",
    steps: [
      "Coba tekan 'Ganti Kamera' atau 'Coba Lagi' untuk memakai pengaturan otomatis.",
      "Jika masih gagal, gunakan mode 'Unggah Foto dari Galeri'.",
    ],
  },
  "not-supported": {
    code: "not-supported",
    title: "Akses Kamera Memerlukan HTTPS",
    description:
      "Browser membatasi akses kamera pada halaman non-HTTPS (kecuali localhost) atau browser tidak mendukung MediaDevices API.",
    steps: [
      "Pastikan kamu membuka situs ini melalui alamat https:// atau http://localhost.",
      "Gunakan browser modern terbaru (Chrome, Safari iOS 14+, Firefox, atau Edge).",
      "Kamu tetap dapat menggunakan mode 'Unggah Foto dari Galeri' tanpa kamera.",
    ],
  },
  unknown: {
    code: "unknown",
    title: "Gagal Mengakses Kamera",
    description:
      "Terjadi kendala tak terduga saat mencoba menyalakan kamera.",
    steps: [
      "Muat ulang halaman lalu izinkan akses kamera saat diminta.",
      "Pastikan tidak ada ekstensi browser yang memblokir WebRTC/kamera.",
      "Atau gunakan mode alternatif 'Unggah Foto dari Galeri'.",
    ],
  },
};

function mapDomErrorToCameraError(err: unknown): CameraErrorInfo {
  if (!(err instanceof DOMException) && !(err instanceof Error)) {
    return CAMERA_ERROR_CATALOG.unknown;
  }

  const name = err.name;
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return CAMERA_ERROR_CATALOG["permission-denied"];
  }
  if (
    name === "NotFoundError" ||
    name === "DevicesNotFoundError"
  ) {
    return CAMERA_ERROR_CATALOG["not-found"];
  }
  if (
    name === "NotReadableError" ||
    name === "TrackStartError" ||
    name === "AbortError"
  ) {
    return CAMERA_ERROR_CATALOG["in-use"];
  }
  if (
    name === "OverconstrainedError" ||
    name === "ConstraintNotSatisfiedError"
  ) {
    return CAMERA_ERROR_CATALOG.overconstrained;
  }

  return CAMERA_ERROR_CATALOG.unknown;
}

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestIdRef = useRef(0);

  const [status, setStatus] = useState<CameraStatus>("idle");
  const [error, setError] = useState<CameraErrorInfo | null>(null);
  const [facingMode, setFacingMode] = useState<CameraFacingMode>("user");
  const [isMirrored, setIsMirrored] = useState<boolean>(true);
  const [devices, setDevices] = useState<VideoDeviceOption[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track cleanup errors on already-ended tracks
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    requestIdRef.current += 1;
    stopStream();
    setStatus("idle");
  }, [stopStream]);

  const refreshDeviceList = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.enumerateDevices
    ) {
      return;
    }
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = allDevices
        .filter((d) => d.kind === "videoinput")
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Kamera ${idx + 1}`,
        }));
      setDevices(videoInputs);
    } catch {
      // Ignore enumerateDevices errors if browser blocks enumeration
    }
  }, []);

  const attachStreamToVideo = useCallback(async (stream: MediaStream) => {
    const video = videoRef.current;
    if (!video) return;

    video.srcObject = stream;
    video.playsInline = true;
    video.muted = true;

    try {
      await video.play();
    } catch {
      // Some browsers resolve play on loadedmetadata instead
    }
  }, []);

  const startCamera = useCallback(
    async (options?: {
      facing?: CameraFacingMode;
      deviceId?: string | null;
    }) => {
      const currentRequestId = ++requestIdRef.current;
      const targetFacing = options?.facing ?? facingMode;
      const targetDeviceId =
        options?.deviceId !== undefined ? options.deviceId : null;

      if (
        typeof window === "undefined" ||
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        stopStream();
        setError(CAMERA_ERROR_CATALOG["not-supported"]);
        setStatus("error");
        return;
      }

      setStatus("requesting");
      setError(null);

      // Stop previous tracks before requesting a new stream so mobile sensors release cleanly
      stopStream();

      const buildConstraints = (useBasicFallback: boolean): MediaStreamConstraints => {
        if (useBasicFallback) {
          return { video: true, audio: false };
        }
        if (targetDeviceId) {
          return {
            video: {
              deviceId: { exact: targetDeviceId },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
            audio: false,
          };
        }
        return {
          video: {
            facingMode: { ideal: targetFacing },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        };
      };

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia(
            buildConstraints(false)
          );
        } catch (err) {
          if (
            err instanceof DOMException &&
            (err.name === "OverconstrainedError" ||
              err.name === "ConstraintNotSatisfiedError")
          ) {
            stream = await navigator.mediaDevices.getUserMedia(
              buildConstraints(true)
            );
          } else {
            throw err;
          }
        }

        // Abort if a newer camera start/stop happened while waiting for permission
        if (currentRequestId !== requestIdRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const activeTrack = stream.getVideoTracks()[0];
        const settings = activeTrack?.getSettings();
        setActiveDeviceId(settings?.deviceId ?? null);

        if (settings?.facingMode === "environment") {
          setFacingMode("environment");
          setIsMirrored(false);
        } else if (settings?.facingMode === "user") {
          setFacingMode("user");
          setIsMirrored(true);
        } else if (!targetDeviceId) {
          setIsMirrored(targetFacing === "user");
        }

        await attachStreamToVideo(stream);
        await refreshDeviceList();

        if (currentRequestId === requestIdRef.current) {
          setStatus("ready");
        }
      } catch (err) {
        if (currentRequestId !== requestIdRef.current) return;
        stopStream();
        setError(mapDomErrorToCameraError(err));
        setStatus("error");
      }
    },
    [attachStreamToVideo, facingMode, refreshDeviceList, stopStream]
  );

  const switchCamera = useCallback(async () => {
    // If multiple devices are known (e.g. desktop with 2 webcams), cycle deviceId
    if (devices.length > 1 && activeDeviceId) {
      const currentIdx = devices.findIndex((d) => d.deviceId === activeDeviceId);
      const nextIdx = (currentIdx + 1) % devices.length;
      const nextDevice = devices[nextIdx];
      const nextFacing: CameraFacingMode =
        facingMode === "user" ? "environment" : "user";
      setFacingMode(nextFacing);
      setIsMirrored(nextFacing === "user");
      await startCamera({ deviceId: nextDevice.deviceId, facing: nextFacing });
      return;
    }

    const nextFacing: CameraFacingMode =
      facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);
    setIsMirrored(nextFacing === "user");
    await startCamera({ facing: nextFacing, deviceId: null });
  }, [activeDeviceId, devices, facingMode, startCamera]);

  const selectDevice = useCallback(
    async (deviceId: string) => {
      await startCamera({ deviceId });
    },
    [startCamera]
  );

  const toggleMirror = useCallback(() => {
    setIsMirrored((prev) => !prev);
  }, []);

  // Re-attach stream if video element mounts/remounts while stream is active
  const bindVideoElement = useCallback(
    (node: HTMLVideoElement | null) => {
      videoRef.current = node;
      if (node && streamRef.current) {
        void attachStreamToVideo(streamRef.current);
      }
    },
    [attachStreamToVideo]
  );

  // Guarantee track.stop() on unmount or page leave
  useEffect(() => {
    const handlePageLeave = () => {
      stopStream();
    };

    window.addEventListener("pagehide", handlePageLeave);
    window.addEventListener("beforeunload", handlePageLeave);

    return () => {
      window.removeEventListener("pagehide", handlePageLeave);
      window.removeEventListener("beforeunload", handlePageLeave);
      stopStream();
    };
  }, [stopStream]);

  return {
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
  };
}
