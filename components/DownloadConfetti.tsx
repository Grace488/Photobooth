"use client";

import { motion, useReducedMotion } from "framer-motion";

const CONFETTI_PIECES = [
  { x: -180, y: -140, rot: -45, color: "#C6F432", shape: "rect" },
  { x: -120, y: -210, rot: 30, color: "#6C4DFF", shape: "circle" },
  { x: -60, y: -180, rot: 75, color: "#2BD9C8", shape: "rect" },
  { x: 0, y: -230, rot: -20, color: "#FF7A2F", shape: "circle" },
  { x: 65, y: -190, rot: 55, color: "#C6F432", shape: "rect" },
  { x: 130, y: -200, rot: -65, color: "#6C4DFF", shape: "rect" },
  { x: 185, y: -135, rot: 40, color: "#2BD9C8", shape: "circle" },
  { x: -150, y: -90, rot: 120, color: "#FF7A2F", shape: "rect" },
  { x: 155, y: -85, rot: -110, color: "#C6F432", shape: "circle" },
  { x: -30, y: -130, rot: 15, color: "#6C4DFF", shape: "rect" },
  { x: 40, y: -125, rot: -35, color: "#FF7A2F", shape: "rect" },
  { x: 95, y: -150, rot: 95, color: "#2BD9C8", shape: "circle" },
];

export function DownloadConfetti({ active }: { active: boolean }) {
  const prefersReducedMotion = useReducedMotion();

  if (!active || prefersReducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      {CONFETTI_PIECES.map((piece, idx) => (
        <motion.span
          key={idx}
          initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
          animate={{
            opacity: [1, 1, 0],
            x: piece.x * 1.4,
            y: [0, piece.y, piece.y + 220],
            scale: [0.5, 1.15, 0.85],
            rotate: piece.rot * 2,
          }}
          transition={{
            duration: 1.25,
            ease: [0.22, 1, 0.36, 1],
          }}
          className={`absolute block border-2 border-[#14111F] ${
            piece.shape === "circle" ? "h-4 w-4 rounded-full" : "h-3.5 w-5 rounded-sm"
          }`}
          style={{ backgroundColor: piece.color }}
        />
      ))}
    </div>
  );
}
