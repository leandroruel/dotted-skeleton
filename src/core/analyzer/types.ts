import type { CornerRadii, Geometry, Rect } from "../../shared/types.js";

export type BlueprintNodeKind =
  | "container"
  | "text"
  | "image"
  | "button"
  | "input"
  | "avatar"
  | "generic";

export type BlueprintAnnotation =
  | "ignore"
  | "container"
  | "text"
  | "image"
  | "button"
  | "input"
  | "avatar"
  | "generic";

export type TextLine = {
  x: number;
  y: number;
  width: number;
  height: number;
  baseline?: number;
};

export type AnalyzedStyle = {
  display: string;
  position: string;
  boxSizing: string;
  visibility: string;
  opacity: number;
  backgroundColor?: string;
  borderTopWidth: number;
  borderRightWidth: number;
  borderBottomWidth: number;
  borderLeftWidth: number;
  borderTopStyle: string;
  borderRightStyle: string;
  borderBottomStyle: string;
  borderLeftStyle: string;
  borderColor?: string;
  borderRadius: CornerRadii;
  overflowX: string;
  overflowY: string;
  fontSize?: number;
  fontWeight?: string;
  lineHeight?: number;
  color?: string;
  objectFit?: string;
  aspectRatio?: string;
};

export type AnalyzedNodeFlags = {
  ignored: boolean;
  clipped: boolean;
  visible: boolean;
  interactive: boolean;
};

export type AnalyzedNode = {
  id: string;
  parentId?: string;
  tagName: string;
  role?: string;
  kind: BlueprintNodeKind;
  annotation?: BlueprintAnnotation;
  geometry: Geometry;
  textLines?: TextLine[];
  style: AnalyzedStyle;
  flags: AnalyzedNodeFlags;
  depth: number;
  order: number;
};

export type BlueprintSnapshot = {
  width: number;
  height: number;
  nodes: AnalyzedNode[];
  capturedAt?: number;
  diagnostics?: string[];
};

export type AnalyzeOptions = {
  includeHidden?: boolean;
  /**
   * Treat `visibility:hidden` as renderable. Used when the loading wrapper hides
   * the real content on purpose and the Analyzer must still measure it.
   */
  ignoreVisibilityHidden?: boolean;
  ignoreSelectors?: readonly string[];
  maxDepth?: number;
  classify?: boolean;
  debug?: boolean;
};

export type TraversedElement = {
  element: Element;
  depth: number;
  style: AnalyzedStyle;
};

export type TextFragment = Rect;
