import { describe, expect, it } from "vitest";
import { generateBlueprint } from "../../src/core/generator/generate-blueprint.js";
import type { BlueprintPrimitive } from "../../src/core/ir/primitives.js";
import { resolveOptions } from "../../src/shared/defaults.js";
import { irDocument, irNode } from "../helpers/ir.js";

function cardDocument() {
  const root = irNode({
    id: "n0",
    kind: "container",
    rect: { x: 0, y: 0, width: 320, height: 240 },
    radii: { topLeft: 14, topRight: 14, bottomRight: 14, bottomLeft: 14 },
    isRoot: true,
    order: 0,
    style: {
      hasBackground: true,
      backgroundColor: "rgb(255, 255, 255)",
      borderRadius: { topLeft: 14, topRight: 14, bottomRight: 14, bottomLeft: 14 },
    },
    children: [
      irNode({
        id: "n1",
        kind: "image",
        rect: { x: 16, y: 16, width: 288, height: 100 },
        radii: { topLeft: 10, topRight: 10, bottomRight: 10, bottomLeft: 10 },
        order: 1,
        style: {
          borderRadius: { topLeft: 10, topRight: 10, bottomRight: 10, bottomLeft: 10 },
        },
      }),
      irNode({
        id: "n2",
        kind: "text",
        rect: { x: 16, y: 128, width: 288, height: 48 },
        order: 2,
        textLines: [
          { x: 16, y: 130, width: 270, height: 16 },
          { x: 16, y: 152, width: 90, height: 16 },
        ],
      }),
      irNode({
        id: "n3",
        kind: "button",
        rect: { x: 16, y: 192, width: 110, height: 32 },
        radii: { topLeft: 8, topRight: 8, bottomRight: 8, bottomLeft: 8 },
        order: 3,
        textLines: [{ x: 34, y: 202, width: 44, height: 14 }],
        style: {
          hasBackground: true,
          borderRadius: { topLeft: 8, topRight: 8, bottomRight: 8, bottomLeft: 8 },
        },
      }),
    ],
  });
  return irDocument(320, 240, [root]);
}

function primitivesOfType<T extends BlueprintPrimitive["type"]>(
  primitives: readonly BlueprintPrimitive[],
  type: T,
): Extract<BlueprintPrimitive, { type: T }>[] {
  return primitives.filter(
    (primitive): primitive is Extract<BlueprintPrimitive, { type: T }> =>
      primitive.type === type,
  );
}

describe("blueprint generator", () => {
  it("generates outlines, anchors, image region and measured text lines", () => {
    const renderable = generateBlueprint(cardDocument(), resolveOptions());
    const paths = primitivesOfType(renderable.primitives, "dotted-path");
    const lines = primitivesOfType(renderable.primitives, "dotted-line");
    const regions = primitivesOfType(renderable.primitives, "dot-region");
    const dots = primitivesOfType(renderable.primitives, "dot");

    expect(paths.length).toBeGreaterThanOrEqual(3); // root, image, button
    expect(dots.length).toBeGreaterThanOrEqual(4); // root corner anchors
    expect(regions).toHaveLength(1); // image
    expect(lines.map((line) => line.width)).toEqual([270, 90, 44]);
    expect(renderable.stats.simplified).toBe(false);
    expect(renderable.primitives.every((item, index) => item.order === index)).toBe(true);
  });

  it("keeps the short last text line short", () => {
    const renderable = generateBlueprint(cardDocument(), resolveOptions());
    const lines = primitivesOfType(renderable.primitives, "dotted-line");
    expect(lines[0]?.width).toBe(270);
    expect(lines[1]?.width).toBe(90);
  });

  it("clips image dot regions with the measured radius", () => {
    const renderable = generateBlueprint(cardDocument(), resolveOptions());
    const region = primitivesOfType(renderable.primitives, "dot-region")[0];
    expect(region?.clipPath).toBeTruthy();
    expect(region?.clipPath).toContain("A10,10");
    expect(region?.dots.length).toBeGreaterThan(0);
  });

  it("does not add a fill region behind a button that has a label", () => {
    const renderable = generateBlueprint(cardDocument(), resolveOptions());
    const button = cardDocument().nodes[0]?.children?.[2];
    const regions = primitivesOfType(renderable.primitives, "dot-region");
    expect(button?.kind).toBe("button");
    expect(regions.some((region) => region.bounds.x === 16 && region.bounds.y === 192)).toBe(
      false,
    );
  });

  it("respects maxDots by growing spacing", () => {
    const renderable = generateBlueprint(cardDocument(), resolveOptions({ maxDots: 12 }));
    expect(renderable.stats.dots).toBeLessThanOrEqual(12);
    expect(renderable.stats.simplified).toBe(true);
  });

  it("respects maxPrimitives", () => {
    const renderable = generateBlueprint(
      cardDocument(),
      resolveOptions({ maxPrimitives: 2 }),
    );
    expect(renderable.primitives.length).toBeLessThanOrEqual(2);
    expect(renderable.stats.droppedPrimitives).toBeGreaterThan(0);
    expect(renderable.primitives[0]?.type).toBe("dotted-path");
  });

  it("is deterministic", () => {
    const options = resolveOptions();
    const first = generateBlueprint(cardDocument(), options);
    const second = generateBlueprint(cardDocument(), options);
    expect(second).toEqual(first);
  });

  it("creates unique and stable primitive ids", () => {
    const renderable = generateBlueprint(cardDocument(), resolveOptions());
    const ids = renderable.primitives.map((primitive) => primitive.id);
    expect(new Set(ids).size).toBe(ids.length);
    const again = generateBlueprint(cardDocument(), resolveOptions());
    expect(again.primitives.map((primitive) => primitive.id)).toEqual(ids);
  });

  it("marks phases in outline -> structure -> content order", () => {
    const renderable = generateBlueprint(cardDocument(), resolveOptions());
    const rank = { outline: 0, structure: 1, content: 2 } as const;
    let previous = 0;
    for (const primitive of renderable.primitives) {
      const current = rank[primitive.phase];
      expect(current).toBeGreaterThanOrEqual(previous);
      previous = current;
    }
  });

  it("does not outline transparent layout-only containers", () => {
    const root = irNode({
      id: "n0",
      kind: "container",
      rect: { x: 0, y: 0, width: 200, height: 100 },
      isRoot: true,
      order: 0,
      children: [
        irNode({
          id: "n1",
          kind: "container",
          rect: { x: 10, y: 10, width: 100, height: 60 },
          order: 1,
        }),
      ],
    });
    const renderable = generateBlueprint(irDocument(200, 100, [root]), resolveOptions());
    const paths = primitivesOfType(renderable.primitives, "dotted-path");
    expect(paths).toHaveLength(1); // root only
  });

  it("creates an ellipse for avatars and clips their grid", () => {
    const root = irNode({
      id: "n0",
      kind: "container",
      rect: { x: 0, y: 0, width: 200, height: 200 },
      isRoot: true,
      order: 0,
      children: [
        irNode({
          id: "n1",
          kind: "avatar",
          rect: { x: 20, y: 20, width: 80, height: 80 },
          order: 1,
        }),
      ],
    });
    const renderable = generateBlueprint(irDocument(200, 200, [root]), resolveOptions());
    const paths = primitivesOfType(renderable.primitives, "dotted-path");
    const regions = primitivesOfType(renderable.primitives, "dot-region");
    expect(paths.some((path) => path.path.includes("A40,40"))).toBe(true);
    expect(regions[0]?.clipPath).toContain("A40,40");
    // Avatars do not get four square corner anchors.
    const anchorCount = primitivesOfType(renderable.primitives, "dot").filter(
      (dot) => dot.role === "anchor",
    ).length;
    expect(anchorCount).toBe(4); // root only
  });

  it("adds an optional background grid as the last layer", () => {
    const renderable = generateBlueprint(
      cardDocument(),
      resolveOptions({ backgroundGrid: true }),
    );
    const background = primitivesOfType(renderable.primitives, "dot-region").find(
      (region) => region.role === "background",
    );
    expect(background).toBeTruthy();
    expect(background?.order).toBe(renderable.primitives.length - 1);
    expect(background?.dots.length).toBeGreaterThan(0);
  });
});
