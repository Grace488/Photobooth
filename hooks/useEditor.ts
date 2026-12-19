"use client";

import { useEffect } from "react";
import { useEditorStore } from "@/lib/editorStore";

/**
 * Coordinates editor selection, undo/redo history, and keyboard shortcuts
 * (Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl/Cmd+D, Delete/Backspace, Escape).
 */
export function useEditor(enabled = true) {
  const doc = useEditorStore((s) => s.doc);
  const pastCount = useEditorStore((s) => s.past.length);
  const futureCount = useEditorStore((s) => s.future.length);
  const selectedElementId = useEditorStore((s) => s.selectedElementId);
  const lastAddedElementId = useEditorStore((s) => s.lastAddedElementId);

  const setSelectedElementId = useEditorStore((s) => s.setSelectedElementId);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const duplicateElement = useEditorStore((s) => s.duplicateElement);
  const deleteElement = useEditorStore((s) => s.deleteElement);
  const moveElementLayer = useEditorStore((s) => s.moveElementLayer);
  const updateElement = useEditorStore((s) => s.updateElement);

  const selectedElement =
    doc.elements.find((el) => el.id === selectedElementId) ?? null;

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      if (isTyping) return;

      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
        return;
      }

      if (mod && e.key.toLowerCase() === "d" && selectedElementId) {
        e.preventDefault();
        duplicateElement(selectedElementId);
        return;
      }

      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedElementId
      ) {
        e.preventDefault();
        deleteElement(selectedElementId);
        return;
      }

      if (e.key === "Escape" && selectedElementId) {
        e.preventDefault();
        setSelectedElementId(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    deleteElement,
    duplicateElement,
    enabled,
    redo,
    selectedElementId,
    setSelectedElementId,
    undo,
  ]);

  return {
    doc,
    canUndo: pastCount > 0,
    canRedo: futureCount > 0,
    pastCount,
    futureCount,
    selectedElementId,
    selectedElement,
    lastAddedElementId,
    setSelectedElementId,
    undo,
    redo,
    duplicateElement,
    deleteElement,
    moveElementLayer,
    updateElement,
  };
}
