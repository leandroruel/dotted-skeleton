import { describe, expect, it } from "vitest";
import {
  DEFAULTS,
  animationSignature,
  geometrySignature,
  resolveOptions,
} from "../../src/shared/defaults.js";
import { validateOptions } from "../../src/shared/validators.js";

describe("options", () => {
  it("resolves defaults", () => {
    const resolved = resolveOptions();
    expect(resolved.dotSpacing).toBe(DEFAULTS.dotSpacing);
    expect(resolved.animation.sequence).toBe("top-down");
    expect(resolved.animation.reveal.enabled).toBe(false);
  });

  it("merges nested animation and reveal options", () => {
    const resolved = resolveOptions({
      dotSpacing: 9,
      animation: { sequence: "left-right", reveal: { enabled: true, durationMs: 120 } },
    });
    expect(resolved.dotSpacing).toBe(9);
    expect(resolved.animation.sequence).toBe("left-right");
    expect(resolved.animation.durationMs).toBe(DEFAULTS.animation.durationMs);
    expect(resolved.animation.reveal.enabled).toBe(true);
    expect(resolved.animation.reveal.durationMs).toBe(120);
    expect(resolved.animation.reveal.mode).toBe("fade");
  });

  it("clamps invalid numbers instead of throwing", () => {
    const resolved = resolveOptions({
      dotSpacing: -1,
      dotRadius: Number.NaN,
      opacity: 4,
      maxDots: 0,
      animation: { durationMs: -5, seed: 4 },
    });
    expect(resolved.dotSpacing).toBe(DEFAULTS.dotSpacing);
    expect(resolved.dotRadius).toBe(DEFAULTS.dotRadius);
    expect(resolved.opacity).toBe(1);
    expect(resolved.maxDots).toBe(1);
    expect(resolved.animation.durationMs).toBe(DEFAULTS.animation.durationMs);
    expect(resolved.animation.seed).toBe(4);
  });

  it("validates obvious mistakes", () => {
    const issues = validateOptions({
      dotSpacing: 0,
      borderSpacing: -2,
      opacity: 2,
      maxDots: 1.5,
      animation: { sequence: "diagonal" as never, staggerMs: -1 },
    });
    expect(issues.some((issue) => issue.includes("dotSpacing"))).toBe(true);
    expect(issues.some((issue) => issue.includes("borderSpacing"))).toBe(true);
    expect(issues.some((issue) => issue.includes("opacity"))).toBe(true);
    expect(issues.some((issue) => issue.includes("maxDots"))).toBe(true);
    expect(issues.some((issue) => issue.includes("sequence"))).toBe(true);
    expect(issues.some((issue) => issue.includes("staggerMs"))).toBe(true);
  });

  it("changes only the expected signatures", () => {
    const base = resolveOptions();
    const spacing = resolveOptions({ dotSpacing: 10 });
    const colour = resolveOptions({ color: "red" });
    const animation = resolveOptions({ animation: { sequence: "random" } });

    expect(geometrySignature(spacing)).not.toBe(geometrySignature(base));
    expect(geometrySignature(colour)).toBe(geometrySignature(base));
    expect(animationSignature(animation)).not.toBe(animationSignature(base));
    expect(animationSignature(colour)).toBe(animationSignature(base));
  });
});
