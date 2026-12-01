import type { ResolvedBlueprintOptions } from "../../shared/defaults.js";
import type { BlueprintNode } from "../ir/blueprint-node.js";
import type { PrimitiveDraft } from "./drafts.js";
import { PRIORITY } from "./path-utils.js";

/**
 * Converts measured text line boxes into dotted horizontal runs. The width of
 * each run is the real Range width, so a short final line stays short.
 */
export function createTextDrafts(
  node: BlueprintNode,
  options: ResolvedBlueprintOptions,
): PrimitiveDraft[] {
  if (!node.textLines || node.textLines.length === 0) return [];
  if (node.kind === "image" || node.kind === "avatar") return [];

  const spacing = Math.max(2, options.dotSpacing * 0.9);
  const radius = Math.max(0.4, options.dotRadius * 0.8);
  const drafts: PrimitiveDraft[] = [];

  for (const line of node.textLines) {
    if (line.width <= 0.5 || line.height <= 0) continue;
    const centerY = line.y + line.height / 2;

    if (line.width < spacing * 1.5) {
      drafts.push({
        type: "dot",
        x: line.x + line.width / 2,
        y: centerY,
        radius,
        role: "text",
        phase: "content",
        priority: PRIORITY.text,
        bounds: {
          x: line.x + line.width / 2 - radius,
          y: centerY - radius,
          width: radius * 2,
          height: radius * 2,
        },
      });
      continue;
    }

    drafts.push({
      type: "dotted-line",
      x: line.x,
      y: centerY,
      width: line.width,
      spacing,
      radius,
      length: line.width,
      phase: "content",
      priority: PRIORITY.text,
      bounds: {
        x: line.x,
        y: centerY - radius,
        width: line.width,
        height: radius * 2,
      },
    });
  }

  return drafts;
}
