import { hasArea } from "../../shared/geometry.js";
import type { ResolvedBlueprintOptions } from "../../shared/defaults.js";
import type { BlueprintNode } from "../ir/blueprint-node.js";
import type { PrimitiveDraft } from "./drafts.js";
import {
  PRIORITY,
  cornerAnchorPoints,
  roundedRectPath,
  roundedRectPerimeter,
} from "./path-utils.js";

function anyRadius(node: BlueprintNode): number {
  const radii = node.style.borderRadius;
  return Math.max(radii.topLeft, radii.topRight, radii.bottomRight, radii.bottomLeft);
}

export function shouldOutlineContainer(node: BlueprintNode, isRoot: boolean): boolean {
  if (node.kind !== "container") return false;
  if (isRoot) return true;
  if (node.annotation === "container") return true;
  if (node.style.hasBorder || node.style.hasBackground) return true;
  return anyRadius(node) >= 4 && hasArea(node.geometry.rect);
}

export function createAnchorDrafts(
  node: BlueprintNode,
  options: ResolvedBlueprintOptions,
  phase: PrimitiveDraft["phase"] = "outline",
): PrimitiveDraft[] {
  if (!options.cornerMarkers) return [];
  const rect = node.geometry.rect;
  if (!hasArea(rect) || rect.width < 10 || rect.height < 10) return [];

  return cornerAnchorPoints(rect, node.style.borderRadius).map((point) => ({
    type: "dot",
    x: point.x,
    y: point.y,
    radius: options.cornerRadius,
    role: "anchor",
    phase,
    priority: PRIORITY.anchors,
    bounds: {
      x: point.x - options.cornerRadius,
      y: point.y - options.cornerRadius,
      width: options.cornerRadius * 2,
      height: options.cornerRadius * 2,
    },
  }));
}

export function createOutlineDrafts(
  node: BlueprintNode,
  options: ResolvedBlueprintOptions,
  isRoot: boolean,
): PrimitiveDraft[] {
  const rect = node.geometry.rect;
  if (!hasArea(rect)) return [];

  const path = roundedRectPath(rect, node.style.borderRadius);
  const length = roundedRectPerimeter(rect, node.style.borderRadius);
  const phase = isRoot ? "outline" : "structure";

  const outline: PrimitiveDraft = {
    type: "dotted-path",
    path,
    spacing: options.borderSpacing,
    radius: options.dotRadius,
    length,
    phase,
    priority: isRoot ? PRIORITY.rootOutline : PRIORITY.outline,
    bounds: rect,
  };

  return [outline, ...createAnchorDrafts(node, options)];
}

export function createContainerDrafts(
  node: BlueprintNode,
  isRoot: boolean,
  options: ResolvedBlueprintOptions,
): PrimitiveDraft[] {
  if (!shouldOutlineContainer(node, isRoot)) return [];
  return createOutlineDrafts(node, options, isRoot);
}
