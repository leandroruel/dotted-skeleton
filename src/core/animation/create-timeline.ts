import type { BlueprintSequence } from "../../shared/defaults.js";
import { clamp, roundTo } from "../../shared/geometry.js";
import type { PrimitivePhase } from "../../shared/types.js";
import type { BlueprintPrimitive } from "../ir/primitives.js";
import { orderPrimitivesForSequence } from "./sequence.js";

export type PrimitiveAnimation = {
  primitiveId: string;
  startMs: number;
  durationMs: number;
  phase: PrimitivePhase;
  order: number;
};

export type BlueprintTimeline = {
  totalDurationMs: number;
  items: PrimitiveAnimation[];
};

export type CreateTimelineOptions = {
  enabled?: boolean;
  durationMs?: number;
  sequence?: BlueprintSequence;
  staggerMs?: number;
  phaseDelayMs?: number;
  seed?: string | number;
  width: number;
  height: number;
};

function emptyTimeline(): BlueprintTimeline {
  return { totalDurationMs: 0, items: [] };
}

/**
 * Builds a deterministic, phase-aware timeline.
 *
 * `durationMs` is a soft target: the timeline never exceeds it, but may be
 * shorter when there are few primitives. Stagger and phase gaps are scaled
 * down together when the requested choreography would run too long.
 */
export function createTimeline(
  primitives: readonly BlueprintPrimitive[],
  options: CreateTimelineOptions,
): BlueprintTimeline {
  if (options.enabled === false || primitives.length === 0) {
    return emptyTimeline();
  }

  const duration = Math.max(0, options.durationMs ?? 900);
  if (duration <= 0) return emptyTimeline();

  const stagger = Math.max(0, options.staggerMs ?? 8);
  const phaseDelay = Math.max(0, options.phaseDelayMs ?? 24);
  const ordered = orderPrimitivesForSequence(primitives, {
    sequence: options.sequence ?? "top-down",
    width: options.width,
    height: options.height,
    seed: options.seed ?? 1,
  });

  const itemDuration = Math.min(duration, Math.max(120, Math.min(260, duration * 0.25)));

  let rawLastStart = 0;
  let previousPhase: PrimitivePhase | undefined = ordered[0]?.phase;
  for (let index = 1; index < ordered.length; index += 1) {
    const primitive = ordered[index];
    if (!primitive) continue;
    rawLastStart += stagger;
    if (previousPhase !== undefined && primitive.phase !== previousPhase) {
      rawLastStart += phaseDelay;
    }
    previousPhase = primitive.phase;
  }

  const availableForStarts = Math.max(0, duration - itemDuration);
  const scale =
    rawLastStart > availableForStarts && rawLastStart > 0
      ? availableForStarts / rawLastStart
      : 1;

  const items: PrimitiveAnimation[] = [];
  let cursor = 0;
  let lastPhase: PrimitivePhase | undefined;

  ordered.forEach((primitive, index) => {
    if (index > 0) {
      cursor += stagger * scale;
      if (lastPhase !== undefined && primitive.phase !== lastPhase) {
        cursor += phaseDelay * scale;
      }
    }
    lastPhase = primitive.phase;

    items.push({
      primitiveId: primitive.id,
      startMs: roundTo(cursor, 2),
      durationMs: roundTo(itemDuration, 2),
      phase: primitive.phase,
      order: primitive.order,
    });
  });

  const last = items[items.length - 1];
  const totalDurationMs = last
    ? Math.min(duration, roundTo(last.startMs + last.durationMs, 2))
    : 0;

  return { totalDurationMs, items };
}

export function timelineItemMap(
  timeline: BlueprintTimeline,
): Map<string, PrimitiveAnimation> {
  return new Map(timeline.items.map((item) => [item.primitiveId, item]));
}

export function clampItemProgress(value: number): number {
  return clamp(value, 0, 1);
}
