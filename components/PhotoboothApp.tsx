"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePhotoboothStore } from "@/lib/store";
import { HeaderBar } from "@/components/HeaderBar";
import { LandingScreen } from "@/components/LandingScreen";
import { LayoutSelectScreen } from "@/components/LayoutSelectScreen";
import { PhotoSessionScreen } from "@/components/PhotoSessionScreen";
import { StudioStageScreen } from "@/components/StudioStageScreen";

const STEP_LABELS = {
  landing: "01 / MULAI",
  layout: "02 / LAYOUT",
  camera: "03 / SESI FOTO",
  studio: "04 / FRAME & UNDUH",
} as const;

export function PhotoboothApp() {
  const stage = usePhotoboothStore((s) => s.stage);
  const setStage = usePhotoboothStore((s) => s.setStage);
  const prefersReducedMotion = useReducedMotion();

  const duration = prefersReducedMotion ? 0 : 0.35;

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      <HeaderBar
        stepLabel={STEP_LABELS[stage]}
        onLogoClick={() => setStage("landing")}
      />

      <AnimatePresence mode="wait">
        {stage === "landing" && (
          <motion.div
            key="landing"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -12 }}
            transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
          >
            <LandingScreen onStart={() => setStage("layout")} />
          </motion.div>
        )}

        {stage === "layout" && (
          <motion.div
            key="layout"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -24 }}
            transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
          >
            <LayoutSelectScreen
              onBack={() => setStage("landing")}
              onContinue={() => setStage("camera")}
            />
          </motion.div>
        )}

        {stage === "camera" && (
          <motion.div
            key="camera"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -24 }}
            transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
          >
            <PhotoSessionScreen
              onBackToLayout={() => setStage("layout")}
              onContinueToStudio={() => setStage("studio")}
            />
          </motion.div>
        )}

        {stage === "studio" && (
          <motion.div
            key="studio"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -24 }}
            transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
          >
            <StudioStageScreen onBackToCamera={() => setStage("camera")} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
