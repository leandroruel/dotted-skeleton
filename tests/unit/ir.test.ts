import { describe, expect, it } from "vitest";
import { createBlueprintDocument } from "../../src/core/ir/normalize-blueprint.js";
import { flattenBlueprintNodes } from "../../src/core/ir/blueprint-document.js";
import { analyzedNode, snapshot } from "../helpers/ir.js";

describe("Blueprint IR normalization", () => {
  it("filters invisible nodes and re-parents visible descendants", () => {
    const document = createBlueprintDocument(
      snapshot({
        width: 200,
        height: 100,
        nodes: [
          analyzedNode({
            id: "n0",
            kind: "container",
            rect: { x: 0, y: 0, width: 200, height: 100 },
            order: 0,
            style: { backgroundColor: "rgb(255, 255, 255)" },
          }),
          analyzedNode({
            id: "n1",
            kind: "container",
            rect: { x: 10, y: 10, width: 100, height: 50 },
            parentId: "n0",
            order: 1,
            visible: false,
          }),
          analyzedNode({
            id: "n2",
            kind: "text",
            rect: { x: 20, y: 20, width: 80, height: 20 },
            parentId: "n1",
            order: 2,
            textLines: [{ x: 20, y: 20, width: 80, height: 20 }],
          }),
        ],
      }),
    );

    const flat = flattenBlueprintNodes(document.nodes);
    expect(flat.map((node) => node.id)).toEqual(["n0", "n2"]);
    expect(flat[0]?.metadata.isRoot).toBe(true);
    expect(flat[0]?.children?.[0]?.id).toBe("n2");
  });

  it("derives border and background flags", () => {
    const document = createBlueprintDocument(
      snapshot({
        width: 100,
        height: 100,
        nodes: [
          analyzedNode({
            id: "n0",
            kind: "container",
            rect: { x: 0, y: 0, width: 100, height: 100 },
            style: {
              backgroundColor: "rgba(0, 0, 0, 0)",
              borderTopWidth: 2,
              borderTopStyle: "solid",
            },
          }),
        ],
      }),
    );
    expect(document.nodes[0]?.style.hasBorder).toBe(true);
    expect(document.nodes[0]?.style.hasBackground).toBe(false);
    expect(document.nodes[0]?.style.borderWidth).toBe(2);
  });

  it("marks visible background colors", () => {
    const document = createBlueprintDocument(
      snapshot({
        width: 100,
        height: 100,
        nodes: [
          analyzedNode({
            id: "n0",
            kind: "container",
            rect: { x: 0, y: 0, width: 100, height: 100 },
            style: { backgroundColor: "rgb(250, 250, 250)" },
          }),
        ],
      }),
    );
    expect(document.nodes[0]?.style.hasBackground).toBe(true);
  });

  it("returns an empty document when nothing is visible", () => {
    const document = createBlueprintDocument(
      snapshot({
        width: 100,
        height: 100,
        nodes: [
          analyzedNode({
            id: "n0",
            kind: "container",
            rect: { x: 0, y: 0, width: 100, height: 100 },
            visible: false,
          }),
        ],
      }),
    );
    expect(document.nodes).toHaveLength(0);
    expect(document.version).toBe(1);
  });
});
