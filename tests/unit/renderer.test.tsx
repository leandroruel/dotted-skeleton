import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createTimeline } from "../../src/core/animation/create-timeline.js";
import type {
  BlueprintPrimitive,
  BlueprintRenderable,
  DotRegionPrimitive,
  DottedLinePrimitive,
  DottedPathPrimitive,
} from "../../src/core/ir/primitives.js";
import { BlueprintSvg } from "../../src/renderer-svg/BlueprintSvg.js";
import { resolveOptions } from "../../src/shared/defaults.js";

const outline: DottedPathPrimitive = {
  id: "p-outline",
  type: "dotted-path",
  phase: "outline",
  order: 0,
  bounds: { x: 0, y: 0, width: 200, height: 100 },
  path: "M0,0 H200 V100 H0 Z",
  spacing: 5,
  radius: 1,
  length: 600,
};

const line: DottedLinePrimitive = {
  id: "p-line",
  type: "dotted-line",
  phase: "content",
  order: 1,
  bounds: { x: 10, y: 20, width: 120, height: 2 },
  x: 10,
  y: 20,
  width: 120,
  spacing: 4,
  radius: 0.9,
  length: 120,
};

const region: DotRegionPrimitive = {
  id: "p-region",
  type: "dot-region",
  phase: "structure",
  order: 2,
  bounds: { x: 10, y: 10, width: 80, height: 40 },
  dots: [
    { x: 20, y: 20 },
    { x: 30, y: 20 },
  ],
  clipPath: "M10,10 H90 V50 H10 Z",
  spacing: 10,
  radius: 0.8,
  role: "grid",
};

const backgroundRegion: DotRegionPrimitive = {
  ...region,
  id: "p-background",
  role: "background",
  phase: "structure",
  order: 3,
  clipPath: undefined,
};

const primitives: BlueprintPrimitive[] = [outline, line, region, backgroundRegion];

function renderable(): BlueprintRenderable {
  return {
    width: 200,
    height: 100,
    primitives,
    stats: { dots: 4, primitives: primitives.length, simplified: false, droppedPrimitives: 0 },
  };
}

describe("BlueprintSvg", () => {
  it("renders a non-interactive overlay with the measured viewBox", () => {
    const { container } = render(
      <BlueprintSvg renderable={renderable()} options={resolveOptions()} />,
    );
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 200 100");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("focusable")).toBe("false");
    expect(svg?.style.pointerEvents).toBe("none");
  });

  it("returns nothing for a zero-sized root", () => {
    const empty = { ...renderable(), width: 0 };
    const { container } = render(
      <BlueprintSvg renderable={empty} options={resolveOptions()} />,
    );
    expect(container.querySelector("svg")).toBeNull();
  });

  it("renders dots as round dashes instead of many nodes", () => {
    const { container } = render(
      <BlueprintSvg renderable={renderable()} options={resolveOptions()} idPrefix="a" />,
    );
    const paths = Array.from(container.querySelectorAll("svg > g path"));
    expect(paths.length).toBe(2);
    for (const path of paths) {
      expect(path.getAttribute("stroke-linecap")).toBe("round");
      expect(path.getAttribute("stroke-dasharray")).toMatch(/^0 /);
    }
  });

  it("groups primitives into the expected layers", () => {
    const { container } = render(
      <BlueprintSvg renderable={renderable()} options={resolveOptions()} />,
    );
    expect(
      container.querySelectorAll(".blueprint-skeleton__outlines > *").length,
    ).toBe(1);
    expect(
      container.querySelectorAll(".blueprint-skeleton__structure > *").length,
    ).toBe(1);
    expect(
      container.querySelectorAll(".blueprint-skeleton__content > *").length,
    ).toBe(1);
    expect(
      container.querySelectorAll(".blueprint-skeleton__background-grid > *").length,
    ).toBe(1);
  });

  it("creates clip paths scoped by prefix", () => {
    const { container } = render(
      <div>
        <BlueprintSvg
          renderable={renderable()}
          options={resolveOptions()}
          idPrefix="first"
        />
        <BlueprintSvg
          renderable={renderable()}
          options={resolveOptions()}
          idPrefix="second"
        />
      </div>,
    );
    const ids = Array.from(container.querySelectorAll("clipPath")).map(
      (element) => element.id,
    );
    expect(ids).toContain("first-clip-p-region");
    expect(ids).toContain("second-clip-p-region");
    expect(new Set(ids).size).toBe(ids.length);

    const clipped = container.querySelector(
      '[clip-path="url(#first-clip-p-region)"]',
    );
    expect(clipped).not.toBeNull();
  });

  it("applies deterministic animation delays when animated", () => {
    const timeline = createTimeline(primitives, {
      enabled: true,
      durationMs: 900,
      sequence: "top-down",
      staggerMs: 8,
      phaseDelayMs: 24,
      seed: 1,
      width: 200,
      height: 100,
    });
    const map = new Map(timeline.items.map((item) => [item.primitiveId, item]));
    const { container } = render(
      <BlueprintSvg
        renderable={renderable()}
        options={resolveOptions()}
        animate
        animationByPrimitive={map}
      />,
    );
    const animated = container.querySelectorAll(".bp-anim-fade, .bp-anim-dot");
    expect(animated.length).toBeGreaterThan(0);
    const first = animated[0] as SVGElement;
    expect(first.style.animationDelay).toMatch(/ms$/);
    expect(first.style.animationDuration).toMatch(/ms$/);
  });

  it("does not animate when disabled", () => {
    const { container } = render(
      <BlueprintSvg renderable={renderable()} options={resolveOptions()} animate={false} />,
    );
    expect(container.querySelector(".bp-anim-fade")).toBeNull();
    expect(container.querySelector(".bp-anim-dot")).toBeNull();
  });

  it("never renders real text content", () => {
    const { container } = render(
      <BlueprintSvg renderable={renderable()} options={resolveOptions()} />,
    );
    expect(container.querySelector("text")).toBeNull();
    expect(container.querySelector("svg")?.textContent).toBe("");
  });

  it("applies the resolved opacity", () => {
    const { container } = render(
      <BlueprintSvg renderable={renderable()} options={resolveOptions({ opacity: 0.4 })} />,
    );
    expect((container.querySelector("svg") as SVGElement).style.opacity).toBe("0.4");
  });
});
