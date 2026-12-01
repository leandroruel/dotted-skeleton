import { describe, expect, it } from "vitest";
import {
  clampRadii,
  cornerAnchorPoints,
  ellipsePath,
  insetRect,
  intersectRects,
  normalizeRect,
  roundedRectPath,
  unionRects,
} from "../../src/shared/geometry.js";

describe("geometry", () => {
  it("normalizes invalid and negative dimensions", () => {
    expect(normalizeRect({ x: Number.NaN, y: 2, width: -10, height: 0 })).toEqual({
      x: 0,
      y: 2,
      width: 0,
      height: 0,
    });
  });

  it("intersects rectangles", () => {
    expect(
      intersectRects({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: -2, width: 10, height: 5 }),
    ).toEqual({ x: 5, y: 0, width: 5, height: 3 });
  });

  it("returns an empty rect when nothing intersects", () => {
    const result = intersectRects(
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 20, y: 20, width: 5, height: 5 },
    );
    expect(result.width * result.height).toBe(0);
  });

  it("unions rectangles", () => {
    expect(
      unionRects([
        { x: 2, y: 3, width: 4, height: 5 },
        { x: 10, y: 1, width: 2, height: 2 },
      ]),
    ).toEqual({ x: 2, y: 1, width: 10, height: 7 });
  });

  it("insets rectangles without producing negative sizes", () => {
    expect(insetRect({ x: 0, y: 0, width: 10, height: 10 }, 4)).toEqual({
      x: 4,
      y: 4,
      width: 2,
      height: 2,
    });
    expect(insetRect({ x: 0, y: 0, width: 4, height: 4 }, 4).width).toBe(0);
  });

  it("clamps radii to edges", () => {
    const radii = clampRadii(
      { topLeft: 20, topRight: 20, bottomRight: 20, bottomLeft: 20 },
      { x: 0, y: 0, width: 10, height: 10 },
    );
    expect(radii.topLeft).toBeCloseTo(5);
    expect(radii.topLeft + radii.topRight).toBeLessThanOrEqual(10);
    expect(radii.topLeft + radii.bottomLeft).toBeLessThanOrEqual(10);
  });

  it("generates square and rounded paths", () => {
    expect(roundedRectPath({ x: 0, y: 0, width: 10, height: 10 })).toBe(
      "M0,0 H10 V10 H0 V0 Z",
    );
    const rounded = roundedRectPath(
      { x: 0, y: 0, width: 10, height: 10 },
      { topLeft: 2, topRight: 2, bottomRight: 2, bottomLeft: 2 },
    );
    expect(rounded).toContain("A2,2");
  });

  it("puts anchors on square vertices and on rounded arc midpoints", () => {
    const square = cornerAnchorPoints(
      { x: 0, y: 0, width: 10, height: 10 },
      { topLeft: 0, topRight: 0, bottomRight: 0, bottomLeft: 0 },
    );
    expect(square[0]).toEqual({ x: 0, y: 0 });
    expect(square[2]).toEqual({ x: 10, y: 10 });

    const rounded = cornerAnchorPoints(
      { x: 0, y: 0, width: 100, height: 100 },
      { topLeft: 10, topRight: 10, bottomRight: 10, bottomLeft: 10 },
    );
    expect(rounded[0]?.x).toBeCloseTo(10 - 10 * Math.SQRT1_2);
    expect(rounded[0]?.y).toBeCloseTo(10 - 10 * Math.SQRT1_2);
  });

  it("generates an ellipse path from a rect", () => {
    expect(ellipsePath({ x: 0, y: 0, width: 20, height: 10 })).toContain("A10,5");
  });
});
