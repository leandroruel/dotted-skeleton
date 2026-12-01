import { clamp } from "../../shared/geometry.js";
import type { BlueprintTimeline, PrimitiveAnimation } from "./create-timeline.js";

/**
 * Maps an elapsed time to the 0..1 progress of one primitive.
 * This function is pure; RAF ownership belongs to the React adapter.
 */
export function primitiveProgress(item: PrimitiveAnimation, elapsedMs: number): number {
  if (item.durationMs <= 0) {
    return elapsedMs >= item.startMs ? 1 : 0;
  }
  return clamp((elapsedMs - item.startMs) / item.durationMs, 0, 1);
}

export function timelineProgress(
  timeline: BlueprintTimeline,
  elapsedMs: number,
): number {
  if (timeline.totalDurationMs <= 0) return elapsedMs >= 0 ? 1 : 0;
  return clamp(elapsedMs / timeline.totalDurationMs, 0, 1);
}

export function isTimelineComplete(
  timeline: BlueprintTimeline,
  elapsedMs: number,
): boolean {
  return timeline.totalDurationMs <= 0 || elapsedMs >= timeline.totalDurationMs;
}
