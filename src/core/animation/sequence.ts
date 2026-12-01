import type { BlueprintSequence } from "../../shared/defaults.js";
import { seededShuffle } from "../../shared/ids.js";
import { rectCenter, distance } from "../../shared/geometry.js";
import type { BlueprintPrimitive } from "../ir/primitives.js";
import type { PrimitivePhase } from "../../shared/types.js";

const PHASE_ORDER: readonly PrimitivePhase[] = ["outline", "structure", "content"];

function centerOf(primitive: BlueprintPrimitive): { x: number; y: number } {
  return rectCenter(primitive.bounds);
}

function compareTopDown(a: BlueprintPrimitive, b: BlueprintPrimitive): number {
  const ca = centerOf(a);
  const cb = centerOf(b);
  return ca.y - cb.y || ca.x - cb.x || a.order - b.order;
}

function compareLeftRight(a: BlueprintPrimitive, b: BlueprintPrimitive): number {
  const ca = centerOf(a);
  const cb = centerOf(b);
  return ca.x - cb.x || ca.y - cb.y || a.order - b.order;
}

function compareCenterOut(
  a: BlueprintPrimitive,
  b: BlueprintPrimitive,
  center: { x: number; y: number },
): number {
  return (
    distance(centerOf(a), center) - distance(centerOf(b), center) || a.order - b.order
  );
}

export type SequenceOptions = {
  sequence: BlueprintSequence;
  width: number;
  height: number;
  seed: string | number;
};

/**
 * Orders primitives by visual phase first, then by the requested geographic
 * sequence. This guarantees that text never starts drawing before the outline
 * of its card.
 */
export function orderPrimitivesForSequence(
  primitives: readonly BlueprintPrimitive[],
  options: SequenceOptions,
): BlueprintPrimitive[] {
  const center = { x: options.width / 2, y: options.height / 2 };
  const groups = new Map<PrimitivePhase, BlueprintPrimitive[]>();
  for (const phase of PHASE_ORDER) groups.set(phase, []);
  for (const primitive of primitives) {
    (groups.get(primitive.phase) ?? []).push(primitive);
  }

  const ordered: BlueprintPrimitive[] = [];

  for (const phase of PHASE_ORDER) {
    const group = groups.get(phase) ?? [];
    if (group.length === 0) continue;

    if (options.sequence === "left-right") {
      group.sort(compareLeftRight);
    } else if (options.sequence === "center-out") {
      group.sort((a, b) => compareCenterOut(a, b, center));
    } else if (options.sequence === "random") {
      const shuffled = seededShuffle(group, `${String(options.seed)}|${phase}`);
      group.splice(0, group.length, ...shuffled);
    } else {
      group.sort(compareTopDown);
    }

    ordered.push(...group);
  }

  return ordered;
}
