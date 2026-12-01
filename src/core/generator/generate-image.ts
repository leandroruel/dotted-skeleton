import { hasArea } from "../../shared/geometry.js";
import type { ResolvedBlueprintOptions } from "../../shared/defaults.js";
import type { BlueprintNode } from "../ir/blueprint-node.js";
import type { PrimitiveDraft } from "./drafts.js";
import { createAnchorDrafts } from "./generate-container.js";
import {
  PRIORITY,
  ellipsePath,
  roundedRectPath,
  roundedRectPerimeter,
} from "./path-utils.js";

function anyRadius(node: BlueprintNode): number {
  const radii = node.style.borderRadius;
  return Math.max(radii.topLeft, radii.topRight, radii.bottomRight, radii.bottomLeft);
}

export function createImageOutlineDrafts(
  node: BlueprintNode,
  options: ResolvedBlueprintOptions,
): PrimitiveDraft[] {
  const rect = node.geometry.rect;
  if (!hasArea(rect)) return [];

  if (node.kind === "avatar") {
    const path = ellipsePath(rect);
    const rx = rect.width / 2;
    const ry = rect.height / 2;
    // Ramanujan's approximation for an ellipse perimeter.
    const length =
      Math.PI *
      (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));

    return [
      {
        type: "dotted-path",
        path,
        spacing: options.borderSpacing,
        radius: options.dotRadius,
        length: Math.max(length, 1),
        phase: "structure",
        priority: PRIORITY.outline,
        bounds: rect,
      },
    ];
  }

  const path = roundedRectPath(rect, node.style.borderRadius);
  const length = roundedRectPerimeter(rect, node.style.borderRadius);
  const outline: PrimitiveDraft = {
    type: "dotted-path",
    path,
    spacing: options.borderSpacing,
    radius: options.dotRadius,
    length,
    phase: "structure",
    priority: PRIORITY.outline,
    bounds: rect,
  };

  const anchors =
    rect.width >= 28 && rect.height >= 28 ? createAnchorDrafts(node, options) : [];
  return [outline, ...anchors];
}

export function createImageRegionDrafts(
  node: BlueprintNode,
  options: ResolvedBlueprintOptions,
): PrimitiveDraft[] {
  const rect = node.geometry.rect;
  if (!hasArea(rect)) return [];

  const spacing =
    node.kind === "avatar" ? options.dotSpacing * 0.85 : options.dotSpacing;
  if (spacing <= 0) return [];

  const inset = Math.max(2, spacing * 0.6);
  const usableWidth = rect.width - inset * 2;
  const usableHeight = rect.height - inset * 2;
  if (usableWidth < spacing * 1.5 || usableHeight < spacing * 1.5) return [];

  const rounded = anyRadius(node) > 0;
  const clipPath =
    node.kind === "avatar"
      ? ellipsePath(rect)
      : rounded
        ? roundedRectPath(rect, node.style.borderRadius)
        : undefined;

  return [
    {
      type: "dot-region",
      inset,
      spacing,
      radius: options.dotRadius * (node.kind === "avatar" ? 0.8 : 0.75),
      ...(clipPath ? { clipPath } : {}),
      role: "grid",
      phase: "content",
      priority: PRIORITY.region,
      bounds: rect,
      align: "root",
    },
  ];
}
