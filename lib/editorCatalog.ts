import type {
  ElementFontFamily,
  ShapeKind,
} from "@/types/photobooth";

export const FONT_OPTIONS: {
  family: ElementFontFamily;
  label: string;
  tag: string;
}[] = [
  { family: "Bricolage Grotesque", label: "Bricolage Grotesque", tag: "Judul" },
  { family: "Instrument Serif", label: "Instrument Serif", tag: "Editorial" },
  { family: "DM Sans", label: "DM Sans", tag: "Modern" },
  { family: "Space Mono", label: "Space Mono", tag: "Mono" },
  { family: "Georgia", label: "Georgia", tag: "Klasik" },
  { family: "Courier New", label: "Courier New", tag: "Mesin Tik" },
];

export const SVG_STICKERS: {
  id: string;
  label: string;
  src: string;
}[] = [
  { id: "sparkle", label: "Kilau Limau", src: "/stickers/sparkle.svg" },
  { id: "camera-zine", label: "Kamera Zine", src: "/stickers/camera-zine.svg" },
  { id: "bolt", label: "Petir Oranye", src: "/stickers/bolt.svg" },
  { id: "tape", label: "Selotip Aqua", src: "/stickers/tape.svg" },
  { id: "spiral", label: "Spiral Ungu", src: "/stickers/spiral.svg" },
  { id: "scissors", label: "Gunting Kolase", src: "/stickers/scissors.svg" },
  { id: "leaf-stem", label: "Daun Garis", src: "/stickers/leaf-stem.svg" },
  { id: "bloom-line", label: "Bunga Lineart", src: "/stickers/bloom-line.svg" },
];

export const EMOJI_STICKERS: { emoji: string; label: string }[] = [
  { emoji: "✨", label: "Kilau" },
  { emoji: "⚡", label: "Energi" },
  { emoji: "📸", label: "Kamera" },
  { emoji: "🎞️", label: "Rol Film" },
  { emoji: "🪩", label: "Disko" },
  { emoji: "🌟", label: "Bintang" },
  { emoji: "🎨", label: "Palet Seni" },
  { emoji: "✂️", label: "Gunting" },
  { emoji: "🔥", label: "Api" },
  { emoji: "🕶️", label: "Kacamata" },
  { emoji: "🌈", label: "Pelangi" },
  { emoji: "🪐", label: "Planet" },
  { emoji: "🎵", label: "Nada" },
  { emoji: "🫶", label: "Simbol Tangan" },
  { emoji: "🏁", label: "Kotak Balap" },
  { emoji: "💫", label: "Orbit" },
];

export const SHAPE_PRESETS: {
  kind: ShapeKind;
  label: string;
  defaultColor: string;
}[] = [
  { kind: "rect", label: "Kotak", defaultColor: "#6C4DFF" },
  { kind: "circle", label: "Lingkaran", defaultColor: "#2BD9C8" },
  { kind: "pill", label: "Kapsul", defaultColor: "#C6F432" },
  { kind: "star", label: "Bintang", defaultColor: "#FF7A2F" },
  { kind: "torn-strip", label: "Sobekan", defaultColor: "#14111F" },
];

export const COLOR_PALETTE = [
  "#14111F",
  "#F6F0E4",
  "#FFFDF8",
  "#6C4DFF",
  "#FF7A2F",
  "#C6F432",
  "#2BD9C8",
  "#E5D9FF",
  "#FFE0C7",
  "#D3FBF5",
];
