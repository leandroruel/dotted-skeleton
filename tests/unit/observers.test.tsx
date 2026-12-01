import { act, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BlueprintSkeleton } from "../../src/react/BlueprintSkeleton.js";
import { domRect, type ViewportRect } from "../helpers/layout.js";

const ZERO: ViewportRect = { x: 0, y: 0, width: 0, height: 0 };

class ControlledResizeObserver implements ResizeObserver {
  static instances: ControlledResizeObserver[] = [];
  private readonly callback: ResizeObserverCallback;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    ControlledResizeObserver.instances.push(this);
  }

  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}

  emit(width: number, height: number): void {
    this.callback(
      [
        {
          target: document.body,
          contentRect: domRect({ x: 0, y: 0, width, height }),
          borderBoxSize: [],
          contentBoxSize: [],
          devicePixelContentBoxSize: [],
        } as unknown as ResizeObserverEntry,
      ],
      this,
    );
  }
}

function installMutableLayout(
  rects: Record<string, ViewportRect>,
  hostRef: { current: ViewportRect },
): void {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
    this: Element,
  ) {
    if (this.hasAttribute("data-blueprint-host")) {
      return domRect(hostRef.current);
    }
    const key = this.getAttribute("data-testid") ?? this.id;
    return domRect((key ? rects[key] : undefined) ?? ZERO);
  });
}

function content(container: HTMLElement): HTMLElement {
  const element = container.querySelector(".blueprint-skeleton__content");
  if (!(element instanceof HTMLElement)) throw new Error("missing content layer");
  return element;
}

function pathCount(container: HTMLElement): number {
  return container.querySelectorAll(".blueprint-skeleton__overlay svg > g path").length;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("observer lifecycle", () => {
  it("reanalyses when the root size changes", async () => {
    vi.stubGlobal("ResizeObserver", ControlledResizeObserver);
    ControlledResizeObserver.instances = [];
    const hostRef = { current: { x: 0, y: 0, width: 320, height: 200 } };
    installMutableLayout(
      { card: { x: 10, y: 10, width: 300, height: 180 } },
      hostRef,
    );

    const { container } = render(
      <BlueprintSkeleton loading>
        <div id="card" data-blueprint="container" />
      </BlueprintSkeleton>,
    );

    expect(
      container.querySelector(".blueprint-skeleton__overlay svg")?.getAttribute("viewBox"),
    ).toBe("0 0 320 200");

    hostRef.current = { x: 0, y: 0, width: 400, height: 200 };
    const observer = ControlledResizeObserver.instances.at(-1);
    expect(observer).toBeTruthy();
    act(() => {
      observer?.emit(400, 200);
    });

    await waitFor(() =>
      expect(
        container
          .querySelector(".blueprint-skeleton__overlay svg")
          ?.getAttribute("viewBox"),
      ).toBe("0 0 400 200"),
    );
  });

  it("reanalyses after relevant DOM mutations", async () => {
    const hostRef = { current: { x: 0, y: 0, width: 320, height: 200 } };
    const rects: Record<string, ViewportRect> = {
      card: { x: 10, y: 10, width: 300, height: 100 },
    };
    installMutableLayout(rects, hostRef);

    const { container } = render(
      <BlueprintSkeleton loading>
        <div id="card" data-blueprint="container" />
      </BlueprintSkeleton>,
    );
    const before = pathCount(container);

    rects.extra = { x: 10, y: 120, width: 200, height: 60 };
    const extra = document.createElement("div");
    extra.id = "extra";
    extra.setAttribute("data-blueprint", "container");
    extra.style.borderRadius = "8px";
    content(container).appendChild(extra);

    await waitFor(() => expect(pathCount(container)).toBeGreaterThan(before));
  });

  it("does not reanalyse when observeMutations is false", async () => {
    const hostRef = { current: { x: 0, y: 0, width: 320, height: 200 } };
    const rects: Record<string, ViewportRect> = {
      card: { x: 10, y: 10, width: 300, height: 100 },
    };
    installMutableLayout(rects, hostRef);

    const { container } = render(
      <BlueprintSkeleton loading observeMutations={false}>
        <div id="card" data-blueprint="container" />
      </BlueprintSkeleton>,
    );
    const before = pathCount(container);

    rects.extra = { x: 10, y: 120, width: 200, height: 60 };
    const extra = document.createElement("div");
    extra.id = "extra";
    extra.setAttribute("data-blueprint", "container");
    extra.style.borderRadius = "8px";
    content(container).appendChild(extra);

    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(pathCount(container)).toBe(before);
  });

  it("ignores mutations produced by its own overlay", async () => {
    const hostRef = { current: { x: 0, y: 0, width: 320, height: 200 } };
    installMutableLayout(
      { card: { x: 10, y: 10, width: 300, height: 120 } },
      hostRef,
    );
    const { container } = render(
      <BlueprintSkeleton loading>
        <div id="card" data-blueprint="container" />
      </BlueprintSkeleton>,
    );

    // Let the initial overlay insertion settle.
    await new Promise((resolve) => setTimeout(resolve, 40));
    const spy = vi.spyOn(Element.prototype, "getBoundingClientRect");
    const calls = spy.mock.calls.length;
    expect(container.querySelector(".blueprint-skeleton__overlay")).not.toBeNull();

    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(spy.mock.calls.length).toBe(calls);
  });
});
