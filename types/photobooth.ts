export type ThemeMode = "light" | "dark";

export type AppStage = "landing" | "layout" | "camera" | "studio";

export type CameraFacingMode = "user" | "environment";

export type CameraErrorCode =
  | "permission-denied"
  | "not-found"
  | "in-use"
  | "overconstrained"
  | "not-supported"
  | "unknown";

export interface CameraErrorInfo {
  code: CameraErrorCode;
  title: string;
  description: string;
  steps: string[];
}

export interface VideoDeviceOption {
  deviceId: string;
  label: string;
}

export type LayoutId =
  | "strip-2"
  | "strip-3"
  | "strip-4"
  | "grid-2x2"
  | "polaroid";

export type CountdownDuration = 3 | 5 | 10;

export interface LayoutSlotSpec {
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutConfig {
  id: LayoutId;
  name: string;
  subtitle: string;
  badge: string;
  slotCount: number;
  canvasWidth: number;
  canvasHeight: number;
  slots: LayoutSlotSpec[];
}

export interface CapturedPhoto {
  id: string;
  slotIndex: number;
  dataUrl: string;
  source: "camera" | "upload";
  width: number;
  height: number;
  mirrored: boolean;
  createdAt: number;
}

export interface SlotTransform {
  panX: number;
  panY: number;
  zoom: number;
}

export type TemplateId =
  | "kolase-majalah"
  | "film-analog"
  | "galeri"
  | "holografik"
  | "risograph"
  | "bauhaus"
  | "botanikal"
  | "stiker-bomb";

export type ElementFontFamily =
  | "Bricolage Grotesque"
  | "Instrument Serif"
  | "DM Sans"
  | "Space Mono"
  | "Georgia"
  | "Courier New";

export interface BaseCanvasElement {
  id: string;
  type: "text" | "shape" | "sticker" | "overlay";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  opacity: number;
  visible: boolean;
  locked?: boolean;
}

export interface TextCanvasElement extends BaseCanvasElement {
  type: "text";
  text: string;
  fontFamily: ElementFontFamily;
  fontSize: number;
  fontStyle: "normal" | "bold" | "italic" | "bold italic";
  fill: string;
  align: "left" | "center" | "right";
  letterSpacing?: number;
}

export type ShapeKind = "rect" | "circle" | "pill" | "star" | "torn-strip";

export interface ShapeCanvasElement extends BaseCanvasElement {
  type: "shape";
  shapeKind: ShapeKind;
  fill: string;
  gradientColors?: string[];
  stroke?: string;
  strokeWidth?: number;
  cornerRadius?: number;
  dash?: number[];
}

export interface StickerCanvasElement extends BaseCanvasElement {
  type: "sticker";
  stickerSrc?: string;
  emoji?: string;
  label: string;
}

export interface OverlayCanvasElement extends BaseCanvasElement {
  type: "overlay";
  src: string;
  label?: string;
}

export type CanvasElement =
  | TextCanvasElement
  | ShapeCanvasElement
  | StickerCanvasElement
  | OverlayCanvasElement;

export interface FrameStyleConfig {
  backgroundColor: string;
  backgroundGradient?: string[];
  borderColor: string;
  borderWidth: number;
  cornerRadius: number;
  slotBorderColor: string;
  slotBorderWidth: number;
  slotCornerRadius: number;
}

export interface FrameTemplateDefinition {
  id: TemplateId;
  name: string;
  tagline: string;
  previewBadgeColor: string;
  style: FrameStyleConfig;
  buildElements: (layout: LayoutConfig) => CanvasElement[];
}

export interface EditorDocument {
  frameName: string;
  templateId: TemplateId | "custom";
  style: FrameStyleConfig;
  elements: CanvasElement[];
}

export interface SnapGuideLine {
  orientation: "vertical" | "horizontal";
  position: number;
}

export interface FrameDesignJson {
  schemaVersion: 1;
  name: string;
  exportedAt: string;
  layout: LayoutId;
  canvas: {
    width: number;
    height: number;
  };
  style: FrameStyleConfig;
  slots: LayoutSlotSpec[];
  elements: CanvasElement[];
}
