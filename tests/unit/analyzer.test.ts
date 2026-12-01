import { beforeEach, describe, expect, it } from "vitest";
import { analyzeRoot } from "../../src/core/analyzer/analyze-root.js";
import { mockTextRects, mockViewportRect, relative } from "../helpers/layout.js";

const ROOT = { x: 100, y: 50, width: 300, height: 220 };

function mount(markup: string): HTMLElement {
  document.body.innerHTML = markup;
  const root = document.getElementById("root");
  if (!root) throw new Error("missing root");
  return root;
}

describe("analyzeRoot", () => {
  beforeEach(() => {
    mockTextRects(
      new Map([
        ["Title", [{ x: 110, y: 154, width: 60, height: 16 }]],
        [
          "Line one line two",
          [
            { x: 110, y: 184, width: 240, height: 16 },
            { x: 110, y: 204, width: 120, height: 16 },
          ],
        ],
        ["Buy", [{ x: 118, y: 248, width: 30, height: 14 }]],
        ["Hidden", [{ x: 110, y: 60, width: 80, height: 16 }]],
      ]),
    );
  });

  function buildCard(): HTMLElement {
    const root = mount(`
      <article id="root" style="border-radius: 12px">
        <img id="cover" alt="" />
        <h2 id="title">Title</h2>
        <p id="body">Line one line two</p>
        <button id="cta">Buy</button>
      </article>
    `);
    mockViewportRect(root, ROOT);
    mockViewportRect(document.getElementById("cover") as Element, {
      x: 110,
      y: 60,
      width: 100,
      height: 80,
    });
    mockViewportRect(document.getElementById("title") as Element, {
      x: 110,
      y: 150,
      width: 200,
      height: 24,
    });
    mockViewportRect(document.getElementById("body") as Element, {
      x: 110,
      y: 180,
      width: 260,
      height: 48,
    });
    mockViewportRect(document.getElementById("cta") as Element, {
      x: 110,
      y: 240,
      width: 90,
      height: 32,
    });
    return root;
  }

  it("captures geometry relative to the root", () => {
    const snapshot = analyzeRoot(buildCard());
    expect(snapshot.width).toBe(300);
    expect(snapshot.height).toBe(220);

    const cover = snapshot.nodes.find((node) => node.tagName === "img");
    expect(cover?.geometry.rect).toEqual({
      x: 10,
      y: 10,
      width: 100,
      height: 80,
    });
    expect(cover?.kind).toBe("image");
    expect(cover?.parentId).toBe("n0");
  });

  it("captures real text lines including the short last line", () => {
    const snapshot = analyzeRoot(buildCard());
    const body = snapshot.nodes.find((node) => node.id === "n3");
    expect(body?.textLines).toHaveLength(2);
    expect(body?.textLines?.[0]).toMatchObject({ x: 10, y: 134, width: 240 });
    expect(body?.textLines?.[1]).toMatchObject({ x: 10, y: 154, width: 120 });
  });

  it("marks interactive controls and keeps a single text line per owner", () => {
    const snapshot = analyzeRoot(buildCard());
    const button = snapshot.nodes.find((node) => node.tagName === "button");
    const title = snapshot.nodes.find((node) => node.tagName === "h2");
    expect(button?.kind).toBe("button");
    expect(button?.flags.interactive).toBe(true);
    expect(button?.textLines).toHaveLength(1);
    expect(title?.textLines).toHaveLength(1);
  });

  it("does not copy literal text into the snapshot", () => {
    const snapshot = analyzeRoot(buildCard());
    const serialized = JSON.stringify(snapshot);
    expect(serialized).not.toContain("Title");
    expect(serialized).not.toContain("Line one");
    expect(serialized).not.toContain("Buy");
  });

  it("filters display:none and annotated-ignore subtrees", () => {
    const root = mount(`
      <div id="root">
        <div id="none" style="display:none"><span id="none-child">x</span></div>
        <div id="ignore" data-blueprint="ignore"><span id="ignore-child">x</span></div>
        <div id="kept"></div>
      </div>
    `);
    mockViewportRect(root, ROOT);
    for (const id of ["none", "none-child", "ignore", "ignore-child", "kept"]) {
      mockViewportRect(document.getElementById(id) as Element, {
        x: 110,
        y: 60,
        width: 10,
        height: 10,
      });
    }

    const snapshot = analyzeRoot(root);
    const ids = snapshot.nodes.map((node) => node.tagName);
    expect(ids).not.toContain("span");
    expect(snapshot.nodes).toHaveLength(2);
  });

  it("honours forced annotations", () => {
    const root = mount(`
      <div id="root">
        <div id="avatar" data-blueprint="avatar"></div>
        <div id="forced-image" data-blueprint="image"></div>
      </div>
    `);
    mockViewportRect(root, ROOT);
    mockViewportRect(document.getElementById("avatar") as Element, {
      x: 110,
      y: 60,
      width: 48,
      height: 48,
    });
    mockViewportRect(document.getElementById("forced-image") as Element, {
      x: 170,
      y: 60,
      width: 100,
      height: 60,
    });

    const snapshot = analyzeRoot(root);
    expect(snapshot.nodes[1]?.kind).toBe("avatar");
    expect(snapshot.nodes[2]?.kind).toBe("image");
  });

  it("marks visibility:hidden as ignored but does not analyse its text", () => {
    const root = mount(`
      <div id="root">
        <p id="hidden" style="visibility:hidden">Hidden</p>
      </div>
    `);
    mockViewportRect(root, ROOT);
    mockViewportRect(document.getElementById("hidden") as Element, {
      x: 110,
      y: 60,
      width: 100,
      height: 20,
    });
    const snapshot = analyzeRoot(root);
    const hidden = snapshot.nodes[1];
    expect(hidden?.flags.visible).toBe(false);
    expect(hidden?.textLines).toBeUndefined();
  });

  it("can measure intentionally hidden loading content", () => {
    const root = mount(`
      <div id="root">
        <div id="layer" style="visibility:hidden">
          <p id="hidden">Hidden</p>
        </div>
      </div>
    `);
    mockViewportRect(root, ROOT);
    mockViewportRect(document.getElementById("layer") as Element, {
      x: 100,
      y: 50,
      width: 300,
      height: 220,
    });
    mockViewportRect(document.getElementById("hidden") as Element, {
      x: 110,
      y: 60,
      width: 100,
      height: 20,
    });

    const snapshot = analyzeRoot(root, { ignoreVisibilityHidden: true });
    const hidden = snapshot.nodes.find((node) => node.tagName === "p");
    expect(hidden?.flags.visible).toBe(true);
    expect(hidden?.textLines).toHaveLength(1);
  });

  it("clips descendants by overflow ancestors", () => {
    const root = mount(`
      <div id="root" style="overflow:hidden">
        <div id="clipped"></div>
        <div id="outside"></div>
      </div>
    `);
    mockViewportRect(root, ROOT);
    mockViewportRect(document.getElementById("clipped") as Element, {
      x: 380,
      y: 60,
      width: 60,
      height: 20,
    });
    mockViewportRect(document.getElementById("outside") as Element, {
      x: 420,
      y: 60,
      width: 60,
      height: 20,
    });

    const snapshot = analyzeRoot(root);
    const clipped = snapshot.nodes.find((node) => node.id === "n1");
    expect(clipped?.flags.clipped).toBe(true);
    expect(clipped?.geometry.rect).toEqual({ x: 280, y: 10, width: 20, height: 20 });
    // Fully clipped nodes stay in the snapshot for diagnostics, but are marked
    // as not visible and are filtered by the generator.
    expect(snapshot.nodes.find((node) => node.id === "n2")?.flags.visible).toBe(false);
  });

  it("returns an empty snapshot for zero-area roots", () => {
    const root = mount(`<div id="root"><span>x</span></div>`);
    mockViewportRect(root, { x: 0, y: 0, width: 0, height: 0 });
    const snapshot = analyzeRoot(root);
    expect(snapshot.nodes).toHaveLength(0);
    expect(snapshot.diagnostics?.join(" ")).toContain("zero");
  });

  it("normalizes clipped coordinates consistently", () => {
    const root = mount(`<div id="root"><div id="child"></div></div>`);
    mockViewportRect(root, ROOT);
    mockViewportRect(document.getElementById("child") as Element, {
      x: 150,
      y: 100,
      width: 20,
      height: 20,
    });
    const snapshot = analyzeRoot(root);
    const child = snapshot.nodes[1];
    expect(child?.geometry.rect).toEqual(relative({ x: 150, y: 100, width: 20, height: 20 }, ROOT));
  });
});
