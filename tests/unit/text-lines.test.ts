import { describe, expect, it } from "vitest";
import { groupTextFragments } from "../../src/core/analyzer/analyze-text.js";

describe("text line grouping", () => {
  it("merges inline fragments on the same line", () => {
    const lines = groupTextFragments([
      { x: 0, y: 0, width: 50, height: 16 },
      { x: 55, y: 1, width: 45, height: 15 },
    ]);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ x: 0, y: 0, width: 100 });
  });

  it("keeps separate visual lines separate", () => {
    const lines = groupTextFragments([
      { x: 0, y: 0, width: 100, height: 16 },
      { x: 0, y: 20, width: 80, height: 16 },
      { x: 0, y: 40, width: 40, height: 16 },
    ]);
    expect(lines.map((line) => line.width)).toEqual([100, 80, 40]);
  });

  it("preserves a short last line", () => {
    const lines = groupTextFragments([
      { x: 0, y: 0, width: 200, height: 16 },
      { x: 0, y: 20, width: 30, height: 16 },
    ]);
    expect(lines[1]?.width).toBe(30);
  });

  it("splits large horizontal gaps into separate segments", () => {
    const lines = groupTextFragments([
      { x: 0, y: 0, width: 20, height: 16 },
      { x: 200, y: 0, width: 20, height: 16 },
    ]);
    expect(lines).toHaveLength(2);
  });

  it("filters empty fragments and sorts by position", () => {
    const lines = groupTextFragments([
      { x: 0, y: 30, width: 10, height: 10 },
      { x: 0, y: 0, width: 0, height: 10 },
      { x: 0, y: 0, width: 10, height: 10 },
    ]);
    expect(lines).toHaveLength(2);
    expect(lines[0]?.y).toBe(0);
  });
});
