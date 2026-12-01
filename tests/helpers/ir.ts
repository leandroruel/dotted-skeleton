import type {
  AnalyzedNode,
  AnalyzedStyle,
  BlueprintNodeKind,
  BlueprintSnapshot,
  TextLine,
} from "../../src/core/analyzer/types.js";
import type { BlueprintNode, BlueprintStyle } from "../../src/core/ir/blueprint-node.js";
import type { BlueprintDocument } from "../../src/core/ir/blueprint-document.js";
import type { CornerRadii, Rect } from "../../src/shared/types.js";

export const ZERO_RADII: CornerRadii = {
  topLeft: 0,
  topRight: 0,
  bottomRight: 0,
  bottomLeft: 0,
};

export function analyzedStyle(partial: Partial<AnalyzedStyle> = {}): AnalyzedStyle {
  return {
    display: "block",
    position: "static",
    boxSizing: "border-box",
    visibility: "visible",
    opacity: 1,
    backgroundColor: "rgba(0, 0, 0, 0)",
    borderTopWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderTopStyle: "none",
    borderRightStyle: "none",
    borderBottomStyle: "none",
    borderLeftStyle: "none",
    borderRadius: ZERO_RADII,
    overflowX: "visible",
    overflowY: "visible",
    ...partial,
  };
}

export function analyzedNode(args: {
  id: string;
  kind: BlueprintNodeKind;
  rect: Rect;
  parentId?: string;
  textLines?: TextLine[];
  style?: Partial<AnalyzedStyle>;
  radii?: Partial<CornerRadii>;
  visible?: boolean;
  annotation?: AnalyzedNode["annotation"];
  order?: number;
  depth?: number;
}): AnalyzedNode {
  const style = analyzedStyle({
    borderRadius: { ...ZERO_RADII, ...args.radii, ...(args.style?.borderRadius ?? {}) },
    ...args.style,
  });
  const visible = args.visible ?? true;
  return {
    id: args.id,
    ...(args.parentId ? { parentId: args.parentId } : {}),
    tagName: args.kind === "image" ? "img" : args.kind === "button" ? "button" : "div",
    kind: args.kind,
    ...(args.annotation ? { annotation: args.annotation } : {}),
    geometry: {
      rect: args.rect,
      radii: style.borderRadius,
    },
    ...(args.textLines ? { textLines: args.textLines } : {}),
    style,
    flags: {
      ignored: !visible,
      clipped: false,
      visible,
      interactive: args.kind === "button" || args.kind === "input",
    },
    depth: args.depth ?? (args.parentId ? 1 : 0),
    order: args.order ?? 0,
  };
}

export function snapshot(args: {
  width: number;
  height: number;
  nodes: AnalyzedNode[];
}): BlueprintSnapshot {
  return {
    width: args.width,
    height: args.height,
    nodes: args.nodes,
    capturedAt: 123,
  };
}

export function blueprintStyle(partial: Partial<BlueprintStyle> = {}): BlueprintStyle {
  return {
    borderTopWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderWidth: 0,
    borderStyle: "none",
    hasBorder: false,
    hasBackground: false,
    backgroundColor: "rgba(0, 0, 0, 0)",
    borderRadius: ZERO_RADII,
    interactive: false,
    ...partial,
  };
}

export function irNode(args: {
  id: string;
  kind: BlueprintNodeKind;
  rect: Rect;
  radii?: Partial<CornerRadii>;
  textLines?: TextLine[];
  style?: Partial<BlueprintStyle>;
  children?: BlueprintNode[];
  order?: number;
  isRoot?: boolean;
}): BlueprintNode {
  return {
    id: args.id,
    sourceId: args.id,
    kind: args.kind,
    geometry: {
      rect: args.rect,
      radii: { ...ZERO_RADII, ...args.radii, ...(args.style?.borderRadius ?? {}) },
    },
    ...(args.textLines ? { textLines: args.textLines } : {}),
    ...(args.children ? { children: args.children } : {}),
    style: blueprintStyle(args.style),
    metadata: {
      depth: args.isRoot ? 0 : 1,
      order: args.order ?? 0,
      ...(args.isRoot ? { isRoot: true } : {}),
    },
  };
}

export function irDocument(
  width: number,
  height: number,
  nodes: BlueprintNode[],
): BlueprintDocument {
  return { width, height, nodes, version: 1 };
}
