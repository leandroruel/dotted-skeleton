import { hasVisibleBackground } from "../../shared/color.js";
import type { BlueprintSnapshot, AnalyzedNode } from "../analyzer/types.js";
import type { BlueprintNode, BlueprintStyle } from "./blueprint-node.js";
import type { BlueprintDocument } from "./blueprint-document.js";

function styleFromAnalyzed(node: AnalyzedNode): BlueprintStyle {
  const style = node.style;
  const widths = [
    style.borderTopWidth,
    style.borderRightWidth,
    style.borderBottomWidth,
    style.borderLeftWidth,
  ];
  const borderWidth = Math.max(...widths);

  const hasBorder =
    widths.some(
      (width, index) =>
        width > 0 &&
        [
          style.borderTopStyle,
          style.borderRightStyle,
          style.borderBottomStyle,
          style.borderLeftStyle,
        ][index] !== "none",
    ) && borderWidth > 0;

  return {
    borderTopWidth: style.borderTopWidth,
    borderRightWidth: style.borderRightWidth,
    borderBottomWidth: style.borderBottomWidth,
    borderLeftWidth: style.borderLeftWidth,
    borderWidth,
    borderStyle: style.borderTopStyle,
    ...(style.borderColor ? { borderColor: style.borderColor } : {}),
    hasBorder,
    hasBackground: hasVisibleBackground(style.backgroundColor),
    ...(style.backgroundColor ? { backgroundColor: style.backgroundColor } : {}),
    borderRadius: style.borderRadius,
    ...(style.fontSize !== undefined ? { fontSize: style.fontSize } : {}),
    ...(style.fontWeight ? { fontWeight: style.fontWeight } : {}),
    ...(style.lineHeight !== undefined ? { lineHeight: style.lineHeight } : {}),
    interactive: node.flags.interactive,
  };
}

/**
 * Converts an analyzed DOM snapshot into the DOM-free Blueprint IR.
 *
 * Only visible nodes are kept. When an invisible node sits between two visible
 * nodes, the visible child is re-parented to the nearest visible ancestor so
 * the drawable tree stays connected without hidden geometry.
 */
export function createBlueprintDocument(snapshot: BlueprintSnapshot): BlueprintDocument {
  const visible = snapshot.nodes.filter((node) => node.flags.visible);
  const visibleBySourceId = new Map<string, BlueprintNode>();
  const analyzedById = new Map<string, AnalyzedNode>();
  for (const node of snapshot.nodes) {
    analyzedById.set(node.id, node);
  }

  const blueprintById = new Map<string, BlueprintNode>();

  for (const analyzed of visible) {
    const node: BlueprintNode = {
      id: analyzed.id,
      sourceId: analyzed.id,
      kind: analyzed.kind,
      ...(analyzed.annotation ? { annotation: analyzed.annotation } : {}),
      geometry: analyzed.geometry,
      ...(analyzed.textLines ? { textLines: analyzed.textLines } : {}),
      style: styleFromAnalyzed(analyzed),
      metadata: {
        depth: analyzed.depth,
        order: analyzed.order,
        interactive: analyzed.flags.interactive,
      },
    };
    blueprintById.set(analyzed.id, node);
    visibleBySourceId.set(analyzed.id, node);
  }

  const roots: BlueprintNode[] = [];

  for (const analyzed of visible) {
    const node = blueprintById.get(analyzed.id);
    if (!node) continue;

    let ancestorId = analyzed.parentId;
    let parent: BlueprintNode | undefined;
    while (ancestorId) {
      parent = visibleBySourceId.get(ancestorId);
      if (parent) break;
      ancestorId = analyzedById.get(ancestorId)?.parentId;
    }

    if (parent) {
      if (!parent.children) parent.children = [];
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortChildren = (node: BlueprintNode): void => {
    node.children?.sort((a, b) => a.metadata.order - b.metadata.order);
    node.children?.forEach(sortChildren);
  };
  roots.sort((a, b) => a.metadata.order - b.metadata.order);
  roots.forEach(sortChildren);

  if (roots[0]) {
    roots[0].metadata.isRoot = true;
  }

  return {
    width: snapshot.width,
    height: snapshot.height,
    nodes: roots,
    version: 1,
  };
}
