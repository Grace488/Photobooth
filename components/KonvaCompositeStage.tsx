"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type Konva from "konva";
import {
  Circle,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  Stage,
  Star,
  Text,
  Transformer,
} from "react-konva";
import type {
  CanvasElement,
  CapturedPhoto,
  EditorDocument,
  LayoutConfig,
  ShapeCanvasElement,
  SlotTransform,
  SnapGuideLine,
  StickerCanvasElement,
  TextCanvasElement,
} from "@/types/photobooth";

function useImageAsset(src?: string): HTMLImageElement | null {
  const [loaded, setLoaded] = useState<{
    src: string;
    image: HTMLImageElement;
  } | null>(null);

  useEffect(() => {
    if (!src) return;
    let active = true;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (active) setLoaded({ src, image: img });
    };
    img.onerror = () => {
      if (active) setLoaded(null);
    };
    img.src = src;
    return () => {
      active = false;
    };
  }, [src]);

  return src && loaded?.src === src ? loaded.image : null;
}

function buildTornStripPoints(width: number, height: number): number[] {
  const pts: number[] = [];
  const teeth = 16;
  for (let i = 0; i <= teeth; i++) {
    const x = (i / teeth) * width;
    const y = i % 2 === 0 ? 0 : 7;
    pts.push(x, y);
  }
  for (let i = teeth; i >= 0; i--) {
    const x = (i / teeth) * width;
    const y = i % 2 === 0 ? height : height - 7;
    pts.push(x, y);
  }
  return pts;
}

function StickerContent({ el }: { el: StickerCanvasElement }) {
  const img = useImageAsset(el.stickerSrc);

  if (el.stickerSrc) {
    if (!img) return null;
    return (
      <KonvaImage
        image={img}
        x={0}
        y={0}
        width={el.width}
        height={el.height}
      />
    );
  }

  if (el.emoji) {
    return (
      <Text
        text={el.emoji}
        x={0}
        y={0}
        width={el.width}
        height={el.height}
        fontSize={Math.min(el.width, el.height) * 0.82}
        align="center"
        verticalAlign="middle"
      />
    );
  }

  return null;
}

function OverlayContent({ src, width, height }: { src: string; width: number; height: number }) {
  const img = useImageAsset(src);
  if (!img) return null;
  return <KonvaImage image={img} x={0} y={0} width={width} height={height} />;
}

function ShapeContent({ el }: { el: ShapeCanvasElement }) {
  if (el.shapeKind === "circle") {
    const radius = Math.min(el.width, el.height) / 2;
    return (
      <Circle
        x={el.width / 2}
        y={el.height / 2}
        radius={radius}
        fill={el.fill}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth ?? 0}
      />
    );
  }

  if (el.shapeKind === "star") {
    const outer = Math.min(el.width, el.height) / 2;
    return (
      <Star
        x={el.width / 2}
        y={el.height / 2}
        numPoints={5}
        innerRadius={outer * 0.45}
        outerRadius={outer}
        fill={el.fill}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth ?? 0}
      />
    );
  }

  if (el.shapeKind === "torn-strip") {
    const points = buildTornStripPoints(el.width, el.height);
    return (
      <Line
        x={0}
        y={0}
        points={points}
        closed
        fill={el.fill}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth ?? 0}
      />
    );
  }

  const radius =
    el.shapeKind === "pill"
      ? Math.min(el.width, el.height) / 2
      : el.cornerRadius ?? 0;

  return (
    <Rect
      x={0}
      y={0}
      width={el.width}
      height={el.height}
      fill={el.fill}
      stroke={el.stroke}
      strokeWidth={el.strokeWidth ?? 0}
      cornerRadius={radius}
      dash={el.dash}
    />
  );
}

function TextContent({ el }: { el: TextCanvasElement }) {
  return (
    <Text
      x={0}
      y={0}
      width={el.width}
      height={el.height}
      text={el.text}
      fontFamily={el.fontFamily}
      fontSize={el.fontSize}
      fontStyle={el.fontStyle}
      fill={el.fill}
      align={el.align}
      letterSpacing={el.letterSpacing ?? 0}
      verticalAlign="middle"
      wrap="word"
    />
  );
}

function PhotoSlotNode({
  slot,
  photo,
  transform,
  cornerRadius,
  borderColor,
  borderWidth,
  isSelected,
  isExporting,
  onSelect,
  onUpdateTransform,
}: {
  slot: LayoutConfig["slots"][number];
  photo: CapturedPhoto | null;
  transform: SlotTransform;
  cornerRadius: number;
  borderColor: string;
  borderWidth: number;
  isSelected: boolean;
  isExporting: boolean;
  onSelect: () => void;
  onUpdateTransform: (patch: Partial<SlotTransform>) => void;
}) {
  const image = useImageAsset(photo?.dataUrl);

  const coverMetrics = useMemo(() => {
    if (!image) return null;
    const iw = image.naturalWidth || image.width;
    const ih = image.naturalHeight || image.height;
    if (!iw || !ih) return null;

    const baseScale = Math.max(slot.width / iw, slot.height / ih);
    const drawW = iw * baseScale * transform.zoom;
    const drawH = ih * baseScale * transform.zoom;
    const baseX = (slot.width - drawW) / 2;
    const baseY = (slot.height - drawH) / 2;
    return {
      drawW,
      drawH,
      x: baseX + transform.panX,
      y: baseY + transform.panY,
    };
  }, [image, slot.height, slot.width, transform.panX, transform.panY, transform.zoom]);

  return (
    <Group x={slot.x} y={slot.y}>
      <Group
        clipFunc={(ctx) => {
          const r = cornerRadius;
          const w = slot.width;
          const h = slot.height;
          ctx.beginPath();
          ctx.moveTo(r, 0);
          ctx.lineTo(w - r, 0);
          ctx.quadraticCurveTo(w, 0, w, r);
          ctx.lineTo(w, h - r);
          ctx.quadraticCurveTo(w, h, w - r, h);
          ctx.lineTo(r, h);
          ctx.quadraticCurveTo(0, h, 0, h - r);
          ctx.lineTo(0, r);
          ctx.quadraticCurveTo(0, 0, r, 0);
          ctx.closePath();
        }}
        onClick={(e) => {
          e.cancelBubble = true;
          onSelect();
        }}
        onTap={(e) => {
          e.cancelBubble = true;
          onSelect();
        }}
      >
        <Rect
          x={0}
          y={0}
          width={slot.width}
          height={slot.height}
          fill="#262038"
        />
        {image && coverMetrics ? (
          <KonvaImage
            image={image}
            x={coverMetrics.x}
            y={coverMetrics.y}
            width={coverMetrics.drawW}
            height={coverMetrics.drawH}
            draggable={!isExporting}
            onDragStart={(e) => {
              e.cancelBubble = true;
              onSelect();
            }}
            onDragEnd={(e) => {
              const node = e.target;
              const baseX = (slot.width - coverMetrics.drawW) / 2;
              const baseY = (slot.height - coverMetrics.drawH) / 2;
              onUpdateTransform({
                panX: node.x() - baseX,
                panY: node.y() - baseY,
              });
            }}
          />
        ) : (
          <Text
            x={0}
            y={slot.height / 2 - 22}
            width={slot.width}
            text={`SLOT #${slot.index + 1}`}
            fontFamily="Space Mono"
            fontSize={28}
            fontStyle="bold"
            fill="#F6F0E4"
            align="center"
            opacity={0.45}
          />
        )}
      </Group>

      <Rect
        x={0}
        y={0}
        width={slot.width}
        height={slot.height}
        cornerRadius={cornerRadius}
        stroke={isSelected && !isExporting ? "#C6F432" : borderColor}
        strokeWidth={
          isSelected && !isExporting ? Math.max(borderWidth, 8) : borderWidth
        }
        listening={false}
      />
    </Group>
  );
}

const SNAP_THRESHOLD = 18;

interface KonvaCompositeStageProps {
  layout: LayoutConfig;
  doc: EditorDocument;
  photos: (CapturedPhoto | null)[];
  slotTransforms: SlotTransform[];
  selectedSlotIndex: number | null;
  selectedElementId: string | null;
  lastAddedElementId: string | null;
  isExporting: boolean;
  onSelectSlot: (idx: number) => void;
  onSelectElement: (id: string | null) => void;
  onUpdateSlotTransform: (idx: number, patch: Partial<SlotTransform>) => void;
  onUpdateElement: (id: string, patch: Partial<CanvasElement>) => void;
  stageRef: React.MutableRefObject<Konva.Stage | null>;
  onScaleChange?: (scale: number) => void;
}

export function KonvaCompositeStage({
  layout,
  doc,
  photos,
  slotTransforms,
  selectedSlotIndex,
  selectedElementId,
  lastAddedElementId,
  isExporting,
  onSelectSlot,
  onSelectElement,
  onUpdateSlotTransform,
  onUpdateElement,
  stageRef,
  onScaleChange,
}: KonvaCompositeStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const layerRef = useRef<Konva.Layer | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const elementRefs = useRef<Record<string, Konva.Group | null>>({});

  const [containerSize, setContainerSize] = useState({ width: 440, height: 640 });
  const [snapGuides, setSnapGuides] = useState<SnapGuideLine[]>([]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        const isDesktop = window.innerWidth >= 1024;
        const maxPreviewHeight = isDesktop
          ? Math.min(window.innerHeight * 0.72, 760)
          : Math.min(window.innerHeight * 0.48, 440);
        setContainerSize({
          width: rect.width,
          height: maxPreviewHeight,
        });
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  const displayScale = useMemo(() => {
    const sx = containerSize.width / layout.canvasWidth;
    const sy = containerSize.height / layout.canvasHeight;
    return Math.min(sx, sy, 0.56);
  }, [
    containerSize.height,
    containerSize.width,
    layout.canvasHeight,
    layout.canvasWidth,
  ]);

  useEffect(() => {
    onScaleChange?.(displayScale);
  }, [displayScale, onScaleChange]);

  const sortedElements = useMemo(() => {
    return [...doc.elements].sort((a, b) => a.zIndex - b.zIndex);
  }, [doc.elements]);

  // Attach Konva Transformer to currently selected element
  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;

    if (!selectedElementId || isExporting) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }

    const targetNode = elementRefs.current[selectedElementId];
    if (targetNode) {
      tr.nodes([targetNode]);
      tr.getLayer()?.batchDraw();
    } else {
      tr.nodes([]);
    }
  }, [selectedElementId, sortedElements, isExporting]);

  // Subtle bounce animation when adding a new sticker (respects reduced motion)
  useEffect(() => {
    if (!lastAddedElementId) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const node = elementRefs.current[lastAddedElementId];
    if (!node) return;
    node.scale({ x: 0.72, y: 0.72 });
    node.to({
      scaleX: 1,
      scaleY: 1,
      duration: 0.28,
      easing: undefined,
    });
  }, [lastAddedElementId]);

  // Compute snap targets (canvas edges, margins, and center)
  const snapStops = useMemo(() => {
    const w = layout.canvasWidth;
    const h = layout.canvasHeight;
    return {
      vertical: [0, 36, w / 2, w - 36, w],
      horizontal: [0, 36, h / 2, h - 36, h],
    };
  }, [layout.canvasHeight, layout.canvasWidth]);

  const handleElementDragMove = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      const node = e.target as unknown as Konva.Group;
      const layer = layerRef.current;
      if (!layer) return;

      const box = node.getClientRect({ relativeTo: layer });
      const activeGuides: SnapGuideLine[] = [];

      const boxPointsX = [
        { offset: 0, value: box.x },
        { offset: box.width / 2, value: box.x + box.width / 2 },
        { offset: box.width, value: box.x + box.width },
      ];

      let snappedX = false;
      for (const stopX of snapStops.vertical) {
        if (snappedX) break;
        for (const pt of boxPointsX) {
          const diff = stopX - pt.value;
          if (Math.abs(diff) < SNAP_THRESHOLD) {
            node.x(node.x() + diff);
            activeGuides.push({ orientation: "vertical", position: stopX });
            snappedX = true;
            break;
          }
        }
      }

      const boxPointsY = [
        { offset: 0, value: box.y },
        { offset: box.height / 2, value: box.y + box.height / 2 },
        { offset: box.height, value: box.y + box.height },
      ];

      let snappedY = false;
      for (const stopY of snapStops.horizontal) {
        if (snappedY) break;
        for (const pt of boxPointsY) {
          const diff = stopY - pt.value;
          if (Math.abs(diff) < SNAP_THRESHOLD) {
            node.y(node.y() + diff);
            activeGuides.push({ orientation: "horizontal", position: stopY });
            snappedY = true;
            break;
          }
        }
      }

      setSnapGuides(activeGuides);
    },
    [snapStops.horizontal, snapStops.vertical]
  );

  const stageW = Math.round(layout.canvasWidth * displayScale);
  const stageH = Math.round(layout.canvasHeight * displayScale);

  const gradColors = doc.style.backgroundGradient;
  const gradientStops = useMemo(() => {
    if (!gradColors || gradColors.length < 2) return undefined;
    const stops: (number | string)[] = [];
    gradColors.forEach((col, i) => {
      stops.push(i / (gradColors.length - 1), col);
    });
    return stops;
  }, [gradColors]);

  return (
    <div
      ref={containerRef}
      className="flex w-full items-center justify-center py-1"
    >
      <div
        className="overflow-hidden rounded-xl shadow-[0_12px_36px_rgba(20,17,31,0.22)]"
        style={{ width: stageW, height: stageH }}
      >
        <Stage
          ref={(node) => {
            stageRef.current = node;
          }}
          width={stageW}
          height={stageH}
          scaleX={displayScale}
          scaleY={displayScale}
          onMouseDown={(e) => {
            const clickedBackground =
              e.target === e.target.getStage() ||
              e.target.name() === "frame-background";
            if (clickedBackground) {
              onSelectElement(null);
            }
          }}
          onTouchStart={(e) => {
            const clickedBackground =
              e.target === e.target.getStage() ||
              e.target.name() === "frame-background";
            if (clickedBackground) {
              onSelectElement(null);
            }
          }}
        >
          <Layer ref={layerRef}>
            {/* Frame Background */}
            <Rect
              name="frame-background"
              x={0}
              y={0}
              width={layout.canvasWidth}
              height={layout.canvasHeight}
              cornerRadius={doc.style.cornerRadius}
              fill={gradientStops ? undefined : doc.style.backgroundColor}
              fillLinearGradientStartPoint={
                gradientStops ? { x: 0, y: 0 } : undefined
              }
              fillLinearGradientEndPoint={
                gradientStops
                  ? { x: layout.canvasWidth, y: layout.canvasHeight }
                  : undefined
              }
              fillLinearGradientColorStops={gradientStops}
              stroke={doc.style.borderColor}
              strokeWidth={doc.style.borderWidth}
            />

            {/* Photo Slots */}
            {layout.slots.map((slot) => (
              <PhotoSlotNode
                key={slot.index}
                slot={slot}
                photo={photos[slot.index] ?? null}
                transform={
                  slotTransforms[slot.index] ?? { panX: 0, panY: 0, zoom: 1 }
                }
                cornerRadius={doc.style.slotCornerRadius}
                borderColor={doc.style.slotBorderColor}
                borderWidth={doc.style.slotBorderWidth}
                isSelected={
                  !selectedElementId && selectedSlotIndex === slot.index
                }
                isExporting={isExporting}
                onSelect={() => {
                  onSelectElement(null);
                  onSelectSlot(slot.index);
                }}
                onUpdateTransform={(patch) =>
                  onUpdateSlotTransform(slot.index, patch)
                }
              />
            ))}

            {/* Interactive Canvas Elements */}
            {sortedElements.map((el) => {
              if (!el.visible) return null;
              return (
                <Group
                  key={el.id}
                  ref={(node) => {
                    elementRefs.current[el.id] = node;
                  }}
                  x={el.x}
                  y={el.y}
                  width={el.width}
                  height={el.height}
                  rotation={el.rotation}
                  opacity={el.opacity}
                  draggable={!isExporting && !el.locked}
                  onClick={(e) => {
                    e.cancelBubble = true;
                    onSelectElement(el.id);
                  }}
                  onTap={(e) => {
                    e.cancelBubble = true;
                    onSelectElement(el.id);
                  }}
                  onDragStart={(e) => {
                    e.cancelBubble = true;
                    onSelectElement(el.id);
                  }}
                  onDragMove={handleElementDragMove}
                  onDragEnd={(e) => {
                    setSnapGuides([]);
                    onUpdateElement(el.id, {
                      x: Math.round(e.target.x()),
                      y: Math.round(e.target.y()),
                    });
                  }}
                  onTransformEnd={(e) => {
                    const node = e.target as unknown as Konva.Group;
                    const sx = node.scaleX();
                    const sy = node.scaleY();
                    node.scaleX(1);
                    node.scaleY(1);

                    const activeAnchor =
                      transformerRef.current?.getActiveAnchor() ?? "";
                    const nextW = Math.max(28, Math.round(el.width * sx));
                    const nextH = Math.max(24, Math.round(el.height * sy));

                    const patch: Partial<CanvasElement> = {
                      x: Math.round(node.x()),
                      y: Math.round(node.y()),
                      width: nextW,
                      height: nextH,
                      rotation: Math.round(node.rotation()),
                    };

                    if (
                      el.type === "text" &&
                      activeAnchor !== "middle-left" &&
                      activeAnchor !== "middle-right"
                    ) {
                      const scaleAvg = (Math.abs(sx) + Math.abs(sy)) / 2;
                      (patch as Partial<TextCanvasElement>).fontSize = Math.max(
                        12,
                        Math.round(el.fontSize * scaleAvg)
                      );
                    }

                    onUpdateElement(el.id, patch);
                  }}
                >
                  {/* Transparent hit target so thin strokes/text are easy to grab */}
                  <Rect
                    x={0}
                    y={0}
                    width={el.width}
                    height={el.height}
                    fill="transparent"
                  />

                  {el.type === "shape" && <ShapeContent el={el} />}
                  {el.type === "text" && <TextContent el={el} />}
                  {el.type === "sticker" && <StickerContent el={el} />}
                  {el.type === "overlay" && (
                    <OverlayContent
                      src={el.src}
                      width={el.width}
                      height={el.height}
                    />
                  )}
                </Group>
              );
            })}

            {/* Snap Guidelines (hidden on export) */}
            {!isExporting &&
              snapGuides.map((guide, i) =>
                guide.orientation === "vertical" ? (
                  <Line
                    key={`vg-${i}`}
                    points={[guide.position, 0, guide.position, layout.canvasHeight]}
                    stroke="#6C4DFF"
                    strokeWidth={3}
                    dash={[12, 8]}
                    listening={false}
                  />
                ) : (
                  <Line
                    key={`hg-${i}`}
                    points={[0, guide.position, layout.canvasWidth, guide.position]}
                    stroke="#6C4DFF"
                    strokeWidth={3}
                    dash={[12, 8]}
                    listening={false}
                  />
                )
              )}

            {/* Interactive Resize & Rotate Transformer */}
            {!isExporting && (
              <Transformer
                ref={transformerRef}
                rotateEnabled
                borderStroke="#6C4DFF"
                borderStrokeWidth={2.5}
                anchorFill="#C6F432"
                anchorStroke="#14111F"
                anchorStrokeWidth={2}
                anchorSize={14}
                anchorCornerRadius={4}
                rotateAnchorOffset={28}
                boundBoxFunc={(oldBox, newBox) => {
                  if (newBox.width < 20 || newBox.height < 18) {
                    return oldBox;
                  }
                  return newBox;
                }}
              />
            )}
          </Layer>
        </Stage>
      </div>
    </div>
  );
}
