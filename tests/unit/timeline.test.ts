import { describe, expect, it } from "vitest";
import {
  createTimeline,
  type CreateTimelineOptions,
} from "../../src/core/animation/create-timeline.js";
import {
  isTimelineComplete,
  primitiveProgress,
  timelineProgress,
} from "../../src/core/animation/progress.js";
import type { BlueprintPrimitive, DotPrimitive } from "../../src/core/ir/primitives.js";
import type { PrimitivePhase } from "../../src/shared/types.js";

function dot(
  id: string,
  x: number,
  y: number,
  phase: PrimitivePhase = "content",
  order = 0,
): DotPrimitive {
  return {
    id,
    type: "dot",
    phase,
    order,
    bounds: { x, y, width: 2, height: 2 },
    x,
    y,
    radius: 1,
    role: "detail",
  };
}

function options(partial: Partial<CreateTimelineOptions> = {}): CreateTimelineOptions {
  return {
    enabled: true,
    durationMs: 900,
    sequence: "top-down",
    staggerMs: 8,
    phaseDelayMs: 24,
    seed: 1,
    width: 200,
    height: 200,
    ...partial,
  };
}

function startOrder(timeline: ReturnType<typeof createTimeline>): string[] {
  return [...timeline.items]
    .sort((a, b) => a.startMs - b.startMs)
    .map((item) => item.primitiveId);
}

describe("animation timeline", () => {
  it("returns an empty timeline for no primitives", () => {
    expect(createTimeline([], options()).items).toEqual([]);
    expect(createTimeline([], options()).totalDurationMs).toBe(0);
  });

  it("returns an empty timeline when disabled", () => {
    expect(createTimeline([dot("a", 0, 0)], options({ enabled: false })).items).toEqual(
      [],
    );
  });

  it("orders top-down by y then x within a phase", () => {
    const timeline = createTimeline(
      [dot("low", 0, 150), dot("high-right", 100, 10), dot("high-left", 10, 10)],
      options(),
    );
    expect(startOrder(timeline)).toEqual(["high-left", "high-right", "low"]);
  });

  it("orders left-right by x", () => {
    const timeline = createTimeline(
      [dot("right", 150, 50), dot("left", 10, 80), dot("middle", 60, 10)],
      options({ sequence: "left-right" }),
    );
    expect(startOrder(timeline)).toEqual(["left", "middle", "right"]);
  });

  it("orders center-out by distance to the root centre", () => {
    const timeline = createTimeline(
      [dot("corner", 0, 0), dot("center", 100, 100), dot("edge", 100, 10)],
      options({ sequence: "center-out" }),
    );
    expect(startOrder(timeline)).toEqual(["center", "edge", "corner"]);
  });

  it("is deterministic for random sequences with a seed", () => {
    const primitives = Array.from({ length: 8 }, (_, index) =>
      dot(`p${index}`, index * 10, index * 5),
    );
    const first = createTimeline(primitives, options({ sequence: "random", seed: "abc" }));
    const second = createTimeline(primitives, options({ sequence: "random", seed: "abc" }));
    const different = createTimeline(
      primitives,
      options({ sequence: "random", seed: "xyz" }),
    );
    expect(startOrder(second)).toEqual(startOrder(first));
    expect(startOrder(different)).not.toEqual(startOrder(first));
  });

  it("respects outline -> structure -> content precedence", () => {
    const timeline = createTimeline(
      [
        dot("content", 0, 0, "content"),
        dot("structure", 100, 100, "structure"),
        dot("outline", 200, 200, "outline"),
      ],
      options(),
    );
    expect(startOrder(timeline)).toEqual(["outline", "structure", "content"]);
  });

  it("never exceeds the requested duration", () => {
    const primitives = Array.from({ length: 50 }, (_, index) =>
      dot(`p${index}`, index, index),
    );
    const timeline = createTimeline(primitives, options({ durationMs: 400, staggerMs: 50 }));
    expect(timeline.items).toHaveLength(50);
    expect(timeline.totalDurationMs).toBeLessThanOrEqual(400);
    for (const item of timeline.items) {
      expect(item.startMs).toBeGreaterThanOrEqual(0);
      expect(item.durationMs).toBeGreaterThan(0);
      expect(item.startMs + item.durationMs).toBeLessThanOrEqual(400.01);
    }
  });

  it("handles a single primitive", () => {
    const timeline = createTimeline([dot("only", 0, 0)], options());
    expect(timeline.items).toHaveLength(1);
    expect(timeline.items[0]?.startMs).toBe(0);
    expect(timeline.totalDurationMs).toBeGreaterThan(0);
  });
});

describe("animation progress", () => {
  const primitive = dot("a", 0, 0);
  const primitives: BlueprintPrimitive[] = [primitive];
  const timeline = createTimeline(primitives, options());

  it("returns 0 before start and 1 after the item ends", () => {
    const item = timeline.items[0];
    expect(item).toBeTruthy();
    if (!item) return;
    expect(primitiveProgress(item, 0)).toBe(0);
    expect(primitiveProgress(item, item.startMs + item.durationMs / 2)).toBeCloseTo(0.5);
    expect(primitiveProgress(item, item.startMs + item.durationMs)).toBe(1);
  });

  it("computes overall timeline progress", () => {
    expect(timelineProgress(timeline, 0)).toBe(0);
    expect(timelineProgress(timeline, timeline.totalDurationMs / 2)).toBeCloseTo(0.5);
    expect(timelineProgress(timeline, timeline.totalDurationMs)).toBe(1);
    expect(isTimelineComplete(timeline, timeline.totalDurationMs)).toBe(true);
  });
});
