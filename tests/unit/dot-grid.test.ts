import { describe, expect, it } from "vitest";
import {
  estimateDotGrid,
  generateDotGrid,
} from "../../src/core/generator/dot-grid.js";
import {
  createBudget,
  estimateDashes,
  fitDashSpacing,
  fitRegionSpacing,
  remainingDots,
} from "../../src/core/generator/budget.js";

describe("dot grid", () => {
  it("aligns to the root origin", () => {
    const dots = generateDotGrid(
      { x: 3, y: 3, width: 94, height: 44 },
      { spacing: 10, radius: 1, inset: 0, align: "root" },
    );
    expect(dots[0]).toEqual({ x: 10, y: 10 });
    expect(estimateDotGrid(
      { x: 3, y: 3, width: 94, height: 44 },
      { spacing: 10, radius: 1, inset: 0, align: "root" },
    )).toBe(dots.length);
  });

  it("aligns to the region centre", () => {
    const dots = generateDotGrid(
      { x: 0, y: 0, width: 100, height: 50 },
      { spacing: 10, radius: 1, inset: 0, align: "region" },
    );
    expect(dots).toHaveLength(50);
    expect(dots[0]).toEqual({ x: 5, y: 5 });
  });

  it("produces at least one dot for a tiny region", () => {
    const dots = generateDotGrid(
      { x: 0, y: 0, width: 5, height: 5 },
      { spacing: 10, radius: 0.5, inset: 0, align: "region" },
    );
    expect(dots).toHaveLength(1);
  });

  it("honours maxDots", () => {
    const dots = generateDotGrid(
      { x: 0, y: 0, width: 1000, height: 1000 },
      { spacing: 1, radius: 0.5, inset: 0, maxDots: 25 },
    );
    expect(dots).toHaveLength(25);
  });

  it("returns no dots when the inset consumes the region", () => {
    expect(
      generateDotGrid(
        { x: 0, y: 0, width: 10, height: 10 },
        { spacing: 2, radius: 1, inset: 10 },
      ),
    ).toEqual([]);
  });
});

describe("generation budget", () => {
  it("estimates dashes conservatively", () => {
    expect(estimateDashes(0, 5)).toBe(0);
    expect(estimateDashes(50, 5)).toBe(11);
  });

  it("grows dash spacing to fit the budget", () => {
    const fit = fitDashSpacing(1000, 5, 10);
    expect(fit?.simplified).toBe(true);
    expect(fit?.dashes).toBeLessThanOrEqual(10);
    expect(fit?.spacing).toBeGreaterThan(5);
  });

  it("grows grid spacing to fit the budget", () => {
    const fit = fitRegionSpacing(1000, 5, 100);
    expect(fit?.simplified).toBe(true);
    expect(fit?.spacing).toBeGreaterThan(5);
  });

  it("tracks remaining dots and primitive limits", () => {
    const budget = createBudget(10, 2);
    expect(remainingDots(budget)).toBe(10);
    budget.dotsUsed = 4;
    budget.primitivesUsed = 1;
    expect(remainingDots(budget)).toBe(6);
    expect(budget.primitivesUsed).toBe(1);
  });
});
