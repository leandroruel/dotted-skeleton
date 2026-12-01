import { hasArea } from "../../shared/geometry.js";
import type { ResolvedBlueprintOptions } from "../../shared/defaults.js";
import type { BlueprintNode } from "../ir/blueprint-node.js";
import type { PrimitiveDraft } from "./drafts.js";
import { createAnchorDrafts } from "./generate-container.js";
import {
  PRIORITY,
  roundedRectPath,
  roundedRectPerimeter,
} from "./path-utils.js";

function subtreeHasText(node: BlueprintNode): boolean {
  if (node.textLines && node.textLines.length > 0) return true;
  return (node.children ?? []).some(subtreeHasText);
}

export function createControlOutlineDrafts(
  node: BlueprintNode,
  options: ResolvedBlueprintOptions,
): PrimitiveDraft[] {
  const rect = node.geometry.rect;
  if (!hasArea(rect)) return [];

  const outline: PrimitiveDraft = {
    type: "dotted-path",
    path: roundedRectPath(rect, node.style.borderRadius),
    spacing: options.borderSpacing,
    radius: options.dotRadius,
    length: roundedRectPerimeter(rect, node.style.borderRadius),
    phase: "structure",
    priority: PRIORITY.outline,
    bounds: rect,
  };

  const anchors =
    rect.width >= 40 && rect.height >= 24 ? createAnchorDrafts(node, options) : [];
  return [outline, ...anchors];
}

export function createControlRegionDrafts(
  node: BlueprintNode,
  options: ResolvedBlueprintOptions,
): PrimitiveDraft[] {
  if (node.kind !== "button") return [];
  if (subtreeHasText(node)) return [];

  const rect = node.geometry.rect;
  if (!hasArea(rect)) return [];

  const spacing = options.dotSpacing * 1.5;
  const inset = Math.max(4, spacing * 0.8);
  if (rect.width - inset * 2 < spacing || rect.height - inset * 2 < spacing) {
    return [];
  }

  return [
    {
      type: "dot-region",
      inset,
      spacing,
      radius: options.dotRadius * 0.7,
      role: "detail",
      phase: "content",
      priority: PRIORITY.region,
      bounds: rect,
      align: "region",
    },
  ];
}
