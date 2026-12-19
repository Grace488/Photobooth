import type { LayoutConfig, LayoutId } from "@/types/photobooth";

export const LAYOUTS: Record<LayoutId, LayoutConfig> = {
  "strip-2": {
    id: "strip-2",
    name: "Strip 2 Foto",
    subtitle: "Dua bingkai vertikal lega bergaya kartu pos",
    badge: "2 SLOT",
    slotCount: 2,
    canvasWidth: 1200,
    canvasHeight: 1800,
    slots: [
      { index: 0, x: 84, y: 88, width: 1032, height: 680 },
      { index: 1, x: 84, y: 816, width: 1032, height: 680 },
    ],
  },
  "strip-3": {
    id: "strip-3",
    name: "Strip 3 Foto",
    subtitle: "Strip klasik photobooth tiga pose beruntun",
    badge: "3 SLOT · POPULER",
    slotCount: 3,
    canvasWidth: 1200,
    canvasHeight: 2400,
    slots: [
      { index: 0, x: 84, y: 90, width: 1032, height: 640 },
      { index: 1, x: 84, y: 774, width: 1032, height: 640 },
      { index: 2, x: 84, y: 1458, width: 1032, height: 640 },
    ],
  },
  "strip-4": {
    id: "strip-4",
    name: "Strip 4 Foto",
    subtitle: "Empat potongan strip panjang untuk cerita lengkap",
    badge: "4 SLOT",
    slotCount: 4,
    canvasWidth: 1200,
    canvasHeight: 3000,
    slots: [
      { index: 0, x: 84, y: 90, width: 1032, height: 620 },
      { index: 1, x: 84, y: 750, width: 1032, height: 620 },
      { index: 2, x: 84, y: 1410, width: 1032, height: 620 },
      { index: 3, x: 84, y: 2070, width: 1032, height: 620 },
    ],
  },
  "grid-2x2": {
    id: "grid-2x2",
    name: "Grid 2×2",
    subtitle: "Empat kotak seimbang dalam format lembar zine",
    badge: "4 SLOT · GRID",
    slotCount: 4,
    canvasWidth: 1400,
    canvasHeight: 1680,
    slots: [
      { index: 0, x: 72, y: 84, width: 606, height: 606 },
      { index: 1, x: 722, y: 84, width: 606, height: 606 },
      { index: 2, x: 72, y: 734, width: 606, height: 606 },
      { index: 3, x: 722, y: 734, width: 606, height: 606 },
    ],
  },
  polaroid: {
    id: "polaroid",
    name: "Polaroid",
    subtitle: "Satu potret ikonik dengan ruang catatan di bawah",
    badge: "1 SLOT · KLASIK",
    slotCount: 1,
    canvasWidth: 1200,
    canvasHeight: 1480,
    slots: [{ index: 0, x: 84, y: 84, width: 1032, height: 1032 }],
  },
};

export const LAYOUT_LIST: LayoutConfig[] = [
  LAYOUTS["strip-2"],
  LAYOUTS["strip-3"],
  LAYOUTS["strip-4"],
  LAYOUTS["grid-2x2"],
  LAYOUTS.polaroid,
];
