"use client";

import { create } from "zustand";
import { LAYOUTS } from "@/lib/layouts";
import { TEMPLATES } from "@/lib/templates";
import type {
  CanvasElement,
  EditorDocument,
  ElementFontFamily,
  FrameStyleConfig,
  LayoutId,
  ShapeKind,
  TemplateId,
} from "@/types/photobooth";

const MAX_HISTORY = 30;

function cloneDocument(doc: EditorDocument): EditorDocument {
  return {
    frameName: doc.frameName,
    templateId: doc.templateId,
    style: {
      ...doc.style,
      backgroundGradient: doc.style.backgroundGradient
        ? [...doc.style.backgroundGradient]
        : undefined,
    },
    elements: doc.elements.map((el) => ({ ...el })),
  };
}

function buildDocumentFromTemplate(
  layoutId: LayoutId,
  templateId: TemplateId
): EditorDocument {
  const layout = LAYOUTS[layoutId];
  const tpl = TEMPLATES[templateId];
  return {
    frameName: tpl.name,
    templateId: tpl.id,
    style: {
      ...tpl.style,
      backgroundGradient: tpl.style.backgroundGradient
        ? [...tpl.style.backgroundGradient]
        : undefined,
    },
    elements: tpl.buildElements(layout),
  };
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function normalizeZIndices(elements: CanvasElement[]): CanvasElement[] {
  const sorted = [...elements].sort((a, b) => a.zIndex - b.zIndex);
  return sorted.map((el, index) => ({ ...el, zIndex: (index + 1) * 10 }));
}

function nextZIndex(elements: CanvasElement[]): number {
  if (elements.length === 0) return 10;
  return Math.max(...elements.map((el) => el.zIndex)) + 10;
}

interface EditorStoreState {
  doc: EditorDocument;
  past: EditorDocument[];
  future: EditorDocument[];
  selectedElementId: string | null;
  lastAddedElementId: string | null;
  initializedForKey: string | null;

  initFromTemplate: (
    layoutId: LayoutId,
    templateId: TemplateId,
    force?: boolean
  ) => void;
  setSelectedElementId: (id: string | null) => void;
  loadDocument: (doc: EditorDocument, layoutId?: LayoutId) => void;

  updateFrameStyle: (
    patch: Partial<FrameStyleConfig>,
    recordHistory?: boolean
  ) => void;
  setFrameName: (name: string) => void;

  addTextElement: (
    layoutId: LayoutId,
    preset?: {
      text?: string;
      fontFamily?: ElementFontFamily;
      fontSize?: number;
      fontStyle?: "normal" | "bold" | "italic" | "bold italic";
      fill?: string;
    }
  ) => void;
  addStickerElement: (
    layoutId: LayoutId,
    sticker: { stickerSrc?: string; emoji?: string; label: string }
  ) => void;
  addShapeElement: (
    layoutId: LayoutId,
    shape: { shapeKind: ShapeKind; fill: string }
  ) => void;
  addOverlayElement: (
    layoutId: LayoutId,
    overlay: { src: string; label?: string }
  ) => void;

  updateElement: (
    id: string,
    patch: Partial<CanvasElement>,
    recordHistory?: boolean
  ) => void;
  commitHistorySnapshot: (previousSnapshot: EditorDocument) => void;
  duplicateElement: (id: string) => void;
  deleteElement: (id: string) => void;
  moveElementLayer: (
    id: string,
    direction: "up" | "down" | "top" | "bottom"
  ) => void;

  undo: () => void;
  redo: () => void;
  resetHistory: () => void;
}

const initialDoc = buildDocumentFromTemplate("strip-3", "kolase-majalah");

function pushPast(past: EditorDocument[], snapshot: EditorDocument): EditorDocument[] {
  const next = [...past, cloneDocument(snapshot)];
  if (next.length > MAX_HISTORY) {
    return next.slice(next.length - MAX_HISTORY);
  }
  return next;
}

export const useEditorStore = create<EditorStoreState>((set, get) => ({
  doc: initialDoc,
  past: [],
  future: [],
  selectedElementId: null,
  lastAddedElementId: null,
  initializedForKey: null,

  initFromTemplate: (layoutId, templateId, force = false) => {
    const key = `${layoutId}:${templateId}`;
    const state = get();
    if (!force && state.initializedForKey?.startsWith(`${layoutId}:`)) {
      return;
    }
    const nextDoc = buildDocumentFromTemplate(layoutId, templateId);
    set({
      doc: nextDoc,
      past: state.initializedForKey ? pushPast(state.past, state.doc) : [],
      future: [],
      selectedElementId: null,
      lastAddedElementId: null,
      initializedForKey: key,
    });
  },

  setSelectedElementId: (selectedElementId) => set({ selectedElementId }),

  loadDocument: (nextDoc, layoutId) =>
    set((state) => ({
      doc: cloneDocument(nextDoc),
      past: pushPast(state.past, state.doc),
      future: [],
      selectedElementId: null,
      lastAddedElementId: null,
      initializedForKey: layoutId
        ? `${layoutId}:imported-${Date.now()}`
        : state.initializedForKey,
    })),

  updateFrameStyle: (patch, recordHistory = true) =>
    set((state) => {
      const nextStyle: FrameStyleConfig = {
        ...state.doc.style,
        ...patch,
      };
      // If user explicitly chooses a solid backgroundColor, clear gradient unless gradient was also passed
      if (
        patch.backgroundColor !== undefined &&
        patch.backgroundGradient === undefined
      ) {
        nextStyle.backgroundGradient = undefined;
      }
      const nextDoc: EditorDocument = {
        ...state.doc,
        templateId: "custom",
        style: nextStyle,
      };
      return {
        doc: nextDoc,
        past: recordHistory ? pushPast(state.past, state.doc) : state.past,
        future: recordHistory ? [] : state.future,
      };
    }),

  setFrameName: (frameName) =>
    set((state) => ({
      doc: { ...state.doc, frameName },
    })),

  addTextElement: (layoutId, preset) =>
    set((state) => {
      const layout = LAYOUTS[layoutId];
      const id = makeId("txt");
      const width = Math.min(540, Math.round(layout.canvasWidth * 0.6));
      const height = 90;
      const offset = (state.doc.elements.length % 5) * 22;
      const newEl: CanvasElement = {
        id,
        type: "text",
        text: preset?.text ?? "Tulis Catatan",
        fontFamily: preset?.fontFamily ?? "Bricolage Grotesque",
        fontSize: preset?.fontSize ?? 52,
        fontStyle: preset?.fontStyle ?? "bold",
        fill:
          preset?.fill ??
          (state.doc.style.backgroundColor === "#14111F"
            ? "#F6F0E4"
            : "#14111F"),
        align: "center",
        x: Math.round((layout.canvasWidth - width) / 2),
        y: Math.round(layout.canvasHeight * 0.45) + offset,
        width,
        height,
        rotation: 0,
        zIndex: nextZIndex(state.doc.elements),
        opacity: 1,
        visible: true,
      };

      return {
        doc: {
          ...state.doc,
          elements: [...state.doc.elements, newEl],
        },
        past: pushPast(state.past, state.doc),
        future: [],
        selectedElementId: id,
        lastAddedElementId: id,
      };
    }),

  addStickerElement: (layoutId, sticker) =>
    set((state) => {
      const layout = LAYOUTS[layoutId];
      const id = makeId("stk");
      const size = sticker.stickerSrc === "/stickers/tape.svg" ? 210 : 140;
      const height = sticker.stickerSrc === "/stickers/tape.svg" ? 74 : 140;
      const offset = (state.doc.elements.length % 5) * 24;
      const newEl: CanvasElement = {
        id,
        type: "sticker",
        stickerSrc: sticker.stickerSrc,
        emoji: sticker.emoji,
        label: sticker.label,
        x: Math.round((layout.canvasWidth - size) / 2) + offset - 30,
        y: Math.round(layout.canvasHeight * 0.38) + offset - 30,
        width: size,
        height,
        rotation: (state.doc.elements.length % 3 - 1) * 6,
        zIndex: nextZIndex(state.doc.elements),
        opacity: 1,
        visible: true,
      };

      return {
        doc: {
          ...state.doc,
          elements: [...state.doc.elements, newEl],
        },
        past: pushPast(state.past, state.doc),
        future: [],
        selectedElementId: id,
        lastAddedElementId: id,
      };
    }),

  addShapeElement: (layoutId, shape) =>
    set((state) => {
      const layout = LAYOUTS[layoutId];
      const id = makeId("shp");
      const width = shape.shapeKind === "torn-strip" ? 420 : 180;
      const height =
        shape.shapeKind === "pill" || shape.shapeKind === "torn-strip"
          ? 84
          : 180;
      const offset = (state.doc.elements.length % 5) * 20;

      const newEl: CanvasElement = {
        id,
        type: "shape",
        shapeKind: shape.shapeKind,
        fill: shape.fill,
        stroke: "#14111F",
        strokeWidth: 4,
        cornerRadius: shape.shapeKind === "rect" ? 18 : 0,
        x: Math.round((layout.canvasWidth - width) / 2) + offset,
        y: Math.round(layout.canvasHeight * 0.42) + offset,
        width,
        height,
        rotation: 0,
        zIndex: nextZIndex(state.doc.elements),
        opacity: 1,
        visible: true,
      };

      return {
        doc: {
          ...state.doc,
          elements: [...state.doc.elements, newEl],
        },
        past: pushPast(state.past, state.doc),
        future: [],
        selectedElementId: id,
        lastAddedElementId: id,
      };
    }),

  addOverlayElement: (layoutId, overlay) =>
    set((state) => {
      const layout = LAYOUTS[layoutId];
      const id = makeId("ovl");
      const newEl: CanvasElement = {
        id,
        type: "overlay",
        src: overlay.src,
        label: overlay.label ?? "Overlay Frame",
        x: 0,
        y: 0,
        width: layout.canvasWidth,
        height: layout.canvasHeight,
        rotation: 0,
        zIndex: nextZIndex(state.doc.elements),
        opacity: 1,
        visible: true,
      };

      return {
        doc: {
          ...state.doc,
          templateId: "custom",
          elements: [...state.doc.elements, newEl],
        },
        past: pushPast(state.past, state.doc),
        future: [],
        selectedElementId: id,
        lastAddedElementId: id,
      };
    }),

  updateElement: (id, patch, recordHistory = true) =>
    set((state) => {
      const exists = state.doc.elements.some((el) => el.id === id);
      if (!exists) return state;
      const nextElements = state.doc.elements.map((el) =>
        el.id === id ? ({ ...el, ...patch } as CanvasElement) : el
      );
      return {
        doc: { ...state.doc, elements: nextElements },
        past: recordHistory ? pushPast(state.past, state.doc) : state.past,
        future: recordHistory ? [] : state.future,
      };
    }),

  commitHistorySnapshot: (previousSnapshot) =>
    set((state) => ({
      past: pushPast(state.past, previousSnapshot),
      future: [],
    })),

  duplicateElement: (id) =>
    set((state) => {
      const source = state.doc.elements.find((el) => el.id === id);
      if (!source) return state;
      const newId = makeId(source.type.slice(0, 3));
      const copy: CanvasElement = {
        ...source,
        id: newId,
        x: source.x + 28,
        y: source.y + 28,
        zIndex: nextZIndex(state.doc.elements),
      };
      return {
        doc: {
          ...state.doc,
          elements: [...state.doc.elements, copy],
        },
        past: pushPast(state.past, state.doc),
        future: [],
        selectedElementId: newId,
        lastAddedElementId: newId,
      };
    }),

  deleteElement: (id) =>
    set((state) => {
      const nextElements = state.doc.elements.filter((el) => el.id !== id);
      if (nextElements.length === state.doc.elements.length) return state;
      return {
        doc: {
          ...state.doc,
          elements: nextElements,
        },
        past: pushPast(state.past, state.doc),
        future: [],
        selectedElementId:
          state.selectedElementId === id ? null : state.selectedElementId,
      };
    }),

  moveElementLayer: (id, direction) =>
    set((state) => {
      const sorted = [...state.doc.elements].sort((a, b) => a.zIndex - b.zIndex);
      const idx = sorted.findIndex((el) => el.id === id);
      if (idx === -1) return state;

      const next = [...sorted];
      const [item] = next.splice(idx, 1);

      if (direction === "up") {
        next.splice(Math.min(sorted.length - 1, idx + 1), 0, item);
      } else if (direction === "down") {
        next.splice(Math.max(0, idx - 1), 0, item);
      } else if (direction === "top") {
        next.push(item);
      } else {
        next.unshift(item);
      }

      const normalized = normalizeZIndices(
        next.map((el, i) => ({ ...el, zIndex: i }))
      );

      return {
        doc: { ...state.doc, elements: normalized },
        past: pushPast(state.past, state.doc),
        future: [],
      };
    }),

  undo: () =>
    set((state) => {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      const nextPast = state.past.slice(0, -1);
      const nextFuture = [cloneDocument(state.doc), ...state.future].slice(
        0,
        MAX_HISTORY
      );
      return {
        doc: cloneDocument(previous),
        past: nextPast,
        future: nextFuture,
        selectedElementId: null,
      };
    }),

  redo: () =>
    set((state) => {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      const nextFuture = state.future.slice(1);
      return {
        doc: cloneDocument(next),
        past: pushPast(state.past, state.doc),
        future: nextFuture,
        selectedElementId: null,
      };
    }),

  resetHistory: () => set({ past: [], future: [] }),
}));
