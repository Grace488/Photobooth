"use client";

import { create } from "zustand";
import { LAYOUTS } from "@/lib/layouts";
import type {
  AppStage,
  CapturedPhoto,
  CountdownDuration,
  LayoutId,
  SlotTransform,
  TemplateId,
  ThemeMode,
} from "@/types/photobooth";

function createEmptySlots(layoutId: LayoutId): (CapturedPhoto | null)[] {
  return Array.from({ length: LAYOUTS[layoutId].slotCount }, () => null);
}

function createDefaultTransforms(layoutId: LayoutId): SlotTransform[] {
  return Array.from({ length: LAYOUTS[layoutId].slotCount }, () => ({
    panX: 0,
    panY: 0,
    zoom: 1,
  }));
}

interface PhotoboothStoreState {
  theme: ThemeMode;
  stage: AppStage;
  soundEnabled: boolean;
  lowPerfMode: boolean;
  selectedLayout: LayoutId;
  countdownSeconds: CountdownDuration;
  photos: (CapturedPhoto | null)[];
  slotTransforms: SlotTransform[];
  selectedTemplate: TemplateId;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setStage: (stage: AppStage) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setLowPerfMode: (lowPerf: boolean) => void;
  setLayout: (layoutId: LayoutId) => void;
  setCountdownSeconds: (seconds: CountdownDuration) => void;
  setSlotPhoto: (slotIndex: number, photo: CapturedPhoto) => void;
  clearSlotPhoto: (slotIndex: number) => void;
  clearAllPhotos: () => void;
  setSlotTransform: (
    slotIndex: number,
    patch: Partial<SlotTransform>
  ) => void;
  resetSlotTransform: (slotIndex: number) => void;
  setSelectedTemplate: (templateId: TemplateId) => void;
  resetSession: () => void;
}

export const usePhotoboothStore = create<PhotoboothStoreState>((set) => ({
  theme: "light",
  stage: "landing",
  soundEnabled: true,
  lowPerfMode: false,
  selectedLayout: "strip-3",
  countdownSeconds: 3,
  photos: createEmptySlots("strip-3"),
  slotTransforms: createDefaultTransforms("strip-3"),
  selectedTemplate: "kolase-majalah",
  setTheme: (theme) => set({ theme }),
  toggleTheme: () =>
    set((state) => ({ theme: state.theme === "light" ? "dark" : "light" })),
  setStage: (stage) => set({ stage }),
  setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
  setLowPerfMode: (lowPerfMode) => set({ lowPerfMode }),
  setLayout: (layoutId) =>
    set((state) => {
      const nextCount = LAYOUTS[layoutId].slotCount;
      const nextPhotos = Array.from({ length: nextCount }, (_, idx) => {
        const existing = state.photos[idx];
        return existing ? { ...existing, slotIndex: idx } : null;
      });
      const nextTransforms = Array.from({ length: nextCount }, (_, idx) => {
        return state.slotTransforms[idx] ?? { panX: 0, panY: 0, zoom: 1 };
      });
      return {
        selectedLayout: layoutId,
        photos: nextPhotos,
        slotTransforms: nextTransforms,
      };
    }),
  setCountdownSeconds: (countdownSeconds) => set({ countdownSeconds }),
  setSlotPhoto: (slotIndex, photo) =>
    set((state) => {
      const next = [...state.photos];
      const nextTransforms = [...state.slotTransforms];
      if (slotIndex >= 0 && slotIndex < next.length) {
        next[slotIndex] = { ...photo, slotIndex };
        nextTransforms[slotIndex] = { panX: 0, panY: 0, zoom: 1 };
      }
      return { photos: next, slotTransforms: nextTransforms };
    }),
  clearSlotPhoto: (slotIndex) =>
    set((state) => {
      const next = [...state.photos];
      const nextTransforms = [...state.slotTransforms];
      if (slotIndex >= 0 && slotIndex < next.length) {
        next[slotIndex] = null;
        nextTransforms[slotIndex] = { panX: 0, panY: 0, zoom: 1 };
      }
      return { photos: next, slotTransforms: nextTransforms };
    }),
  clearAllPhotos: () =>
    set((state) => ({
      photos: createEmptySlots(state.selectedLayout),
      slotTransforms: createDefaultTransforms(state.selectedLayout),
    })),
  setSlotTransform: (slotIndex, patch) =>
    set((state) => {
      const next = [...state.slotTransforms];
      if (slotIndex >= 0 && slotIndex < next.length) {
        next[slotIndex] = { ...next[slotIndex], ...patch };
      }
      return { slotTransforms: next };
    }),
  resetSlotTransform: (slotIndex) =>
    set((state) => {
      const next = [...state.slotTransforms];
      if (slotIndex >= 0 && slotIndex < next.length) {
        next[slotIndex] = { panX: 0, panY: 0, zoom: 1 };
      }
      return { slotTransforms: next };
    }),
  setSelectedTemplate: (selectedTemplate) => set({ selectedTemplate }),
  resetSession: () =>
    set((state) => ({
      stage: "landing",
      photos: createEmptySlots(state.selectedLayout),
      slotTransforms: createDefaultTransforms(state.selectedLayout),
    })),
}));
