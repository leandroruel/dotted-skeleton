import { act, render, waitFor } from "@testing-library/react";
import { StrictMode, useEffect, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BlueprintSkeleton } from "../../src/react/BlueprintSkeleton.js";
import { useBlueprint } from "../../src/react/use-blueprint.js";
import { domRect, type ViewportRect } from "../helpers/layout.js";

const ZERO: ViewportRect = { x: 0, y: 0, width: 0, height: 0 };
const HOST: ViewportRect = { x: 0, y: 0, width: 320, height: 200 };

type LayoutElements = Record<string, ViewportRect>;

function installLayout(
  elements: LayoutElements = {},
  options: { host?: ViewportRect; throwOnHost?: boolean } = {},
): void {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
    this: Element,
  ) {
    if (this.hasAttribute("data-blueprint-host") || this.id === "harness") {
      if (options.throwOnHost) throw new Error("layout exploded");
      return domRect(options.host ?? HOST);
    }
    const key = this.getAttribute("data-testid") ?? this.id;
    return domRect((key ? elements[key] : undefined) ?? ZERO);
  });
}

function mediaQuery(matches: boolean): void {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        matches,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  );
}

function Card({ id = "card" }: { id?: string }) {
  return (
    <article id={id} data-blueprint="container">
      <div id={`${id}-inner`} />
    </article>
  );
}

describe("BlueprintSkeleton", () => {
  it("renders children continuously while toggling loading", () => {
    installLayout({
      card: { x: 10, y: 10, width: 300, height: 180 },
      "card-inner": { x: 20, y: 20, width: 100, height: 40 },
    });

    let effects = 0;
    function Tracked() {
      const [value] = useState("stable");
      useEffect(() => {
        effects += 1;
      }, []);
      return (
        <div id="card" data-blueprint="container">
          {value}
        </div>
      );
    }

    const { container, rerender } = render(
      <BlueprintSkeleton loading>
        <Tracked />
      </BlueprintSkeleton>,
    );
    const original = container.querySelector("#card");
    expect(original).not.toBeNull();
    expect(effects).toBe(1);

    rerender(
      <BlueprintSkeleton loading={false}>
        <Tracked />
      </BlueprintSkeleton>,
    );

    expect(container.querySelector("#card")).toBe(original);
    expect(effects).toBe(1);
  });

  it("hides and inerts the content while showing the overlay and status", async () => {
    installLayout({
      card: { x: 10, y: 10, width: 300, height: 180 },
    });
    const { container } = render(
      <BlueprintSkeleton loading loadingLabel="Carregando">
        <Card />
      </BlueprintSkeleton>,
    );

    const content = container.querySelector(".blueprint-skeleton__content");
    expect(content?.getAttribute("aria-hidden")).toBe("true");
    expect((content as HTMLElement).style.visibility).toBe("hidden");
    await waitFor(() => expect(content?.hasAttribute("inert")).toBe(true));

    const host = container.querySelector("[data-blueprint-host]");
    expect(host?.getAttribute("aria-busy")).toBe("true");
    expect(host?.getAttribute("data-blueprint-status")).toBe("complete");

    const overlay = container.querySelector(".blueprint-skeleton__overlay");
    expect(overlay).not.toBeNull();
    expect(overlay?.getAttribute("data-blueprint")).toBe("ignore");
    expect((overlay as HTMLElement).style.pointerEvents).toBe("none");

    const svg = overlay?.querySelector("svg");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 320 200");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect((svg as SVGElement).style.pointerEvents).toBe("none");

    const status = container.querySelector('[role="status"]');
    expect(status?.textContent).toBe("Carregando");
    expect(status?.getAttribute("aria-live")).toBe("polite");
  });

  it("restores content and removes the overlay when loading finishes", () => {
    installLayout({ card: { x: 10, y: 10, width: 300, height: 180 } });
    const { container, rerender } = render(
      <BlueprintSkeleton loading>
        <Card />
      </BlueprintSkeleton>,
    );
    expect(container.querySelector(".blueprint-skeleton__overlay")).not.toBeNull();

    rerender(
      <BlueprintSkeleton loading={false}>
        <Card />
      </BlueprintSkeleton>,
    );

    const content = container.querySelector(".blueprint-skeleton__content");
    expect(content?.getAttribute("aria-hidden")).toBeNull();
    expect((content as HTMLElement).style.visibility).toBe("");
    expect(content?.hasAttribute("inert")).toBe(false);
    expect(container.querySelector(".blueprint-skeleton__overlay")).toBeNull();
    expect(container.querySelector('[role="status"]')).toBeNull();
  });

  it("keeps the overlay for the configured reveal duration", () => {
    vi.useFakeTimers();
    try {
      installLayout({ card: { x: 10, y: 10, width: 300, height: 180 } });
      const { container, rerender } = render(
        <BlueprintSkeleton
          loading
          options={{ animation: { reveal: { enabled: true, durationMs: 200 } } }}
        >
          <Card />
        </BlueprintSkeleton>,
      );

      rerender(
        <BlueprintSkeleton
          loading={false}
          options={{ animation: { reveal: { enabled: true, durationMs: 200 } } }}
        >
          <Card />
        </BlueprintSkeleton>,
      );

      const overlay = container.querySelector(".blueprint-skeleton__overlay");
      expect(overlay?.getAttribute("data-reveal")).toBe("fade");

      act(() => {
        vi.advanceTimersByTime(220);
      });

      expect(container.querySelector(".blueprint-skeleton__overlay")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("never copies text or input values into the overlay", () => {
    installLayout({
      card: { x: 10, y: 10, width: 300, height: 180 },
      title: { x: 20, y: 20, width: 120, height: 20 },
      field: { x: 20, y: 60, width: 200, height: 32 },
    });
    const { container } = render(
      <BlueprintSkeleton loading>
        <article id="card" data-blueprint="container">
          <h2 id="title">Secret title</h2>
          <input id="field" defaultValue="hunter2" />
        </article>
      </BlueprintSkeleton>,
    );

    const overlay = container.querySelector(".blueprint-skeleton__overlay");
    expect(overlay?.innerHTML).not.toContain("Secret");
    expect(overlay?.innerHTML).not.toContain("hunter2");
    expect(overlay?.querySelector("text")).toBeNull();
  });

  it("supports a custom host element", () => {
    installLayout({ card: { x: 10, y: 10, width: 300, height: 180 } });
    const { container } = render(
      <BlueprintSkeleton loading as="section" className="custom">
        <Card />
      </BlueprintSkeleton>,
    );
    const host = container.firstElementChild;
    expect(host?.tagName).toBe("SECTION");
    expect(host?.className).toContain("custom");
  });

  it("supports fragments and multiple children", () => {
    installLayout({
      a: { x: 0, y: 0, width: 100, height: 40 },
      b: { x: 0, y: 50, width: 100, height: 40 },
    });
    const { container } = render(
      <BlueprintSkeleton loading>
        <>
          <div id="a" data-blueprint="container" />
          <div id="b" data-blueprint="container" />
        </>
      </BlueprintSkeleton>,
    );
    expect(container.querySelectorAll(".blueprint-skeleton__content > *")).toHaveLength(2);
    expect(container.querySelector(".blueprint-skeleton__overlay svg")).not.toBeNull();
  });

  it("disables animation under prefers-reduced-motion", () => {
    mediaQuery(true);
    installLayout({ card: { x: 10, y: 10, width: 300, height: 180 } });
    const { container } = render(
      <BlueprintSkeleton loading>
        <Card />
      </BlueprintSkeleton>,
    );
    expect(container.querySelector(".bp-anim-fade, .bp-anim-dot")).toBeNull();
  });

  it("animates when motion is allowed", () => {
    mediaQuery(false);
    installLayout({ card: { x: 10, y: 10, width: 300, height: 180 } });
    const { container } = render(
      <BlueprintSkeleton loading>
        <Card />
      </BlueprintSkeleton>,
    );
    expect(container.querySelector(".bp-anim-fade, .bp-anim-dot")).not.toBeNull();
  });

  it("disables animation when options.animation.enabled is false", () => {
    installLayout({ card: { x: 10, y: 10, width: 300, height: 180 } });
    const { container } = render(
      <BlueprintSkeleton loading options={{ animation: { enabled: false } }}>
        <Card />
      </BlueprintSkeleton>,
    );
    expect(container.querySelector(".bp-anim-fade, .bp-anim-dot")).toBeNull();
  });

  it("reports analyser errors without crashing", () => {
    installLayout({}, { throwOnHost: true });
    const onError = vi.fn();
    const { container } = render(
      <BlueprintSkeleton loading onError={onError}>
        <Card />
      </BlueprintSkeleton>,
    );
    expect(onError).toHaveBeenCalledOnce();
    expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(Error);
    expect(container.querySelector(".blueprint-skeleton__content")).not.toBeNull();
    expect(container.querySelector(".blueprint-skeleton__overlay")).toBeNull();
  });

  it("survives Strict Mode double effects with a single overlay", () => {
    installLayout({ card: { x: 10, y: 10, width: 300, height: 180 } });
    const { container } = render(
      <StrictMode>
        <BlueprintSkeleton loading>
          <Card />
        </BlueprintSkeleton>
      </StrictMode>,
    );
    expect(container.querySelectorAll(".blueprint-skeleton__overlay")).toHaveLength(1);
    expect(container.querySelectorAll(".blueprint-skeleton__overlay svg")).toHaveLength(1);
  });

  it("disconnects observers on unmount", () => {
    installLayout({ card: { x: 10, y: 10, width: 300, height: 180 } });
    const resizeDisconnect = vi.spyOn(ResizeObserver.prototype, "disconnect");
    const mutationDisconnect = vi.spyOn(MutationObserver.prototype, "disconnect");

    const { unmount } = render(
      <BlueprintSkeleton loading>
        <Card />
      </BlueprintSkeleton>,
    );

    unmount();
    expect(resizeDisconnect).toHaveBeenCalled();
    expect(mutationDisconnect).toHaveBeenCalled();
  });
});

describe("useBlueprint", () => {
  it("attaches a ref, returns an overlay and reports status", async () => {
    installLayout({ child: { x: 10, y: 10, width: 80, height: 20 } });
    function Harness({ loading }: { loading: boolean }) {
      const { ref, overlay, status } = useBlueprint({ loading });
      return (
        <article ref={ref} id="harness">
          <div id="child" data-blueprint="container" />
          {overlay}
          <span data-testid="status">{status}</span>
        </article>
      );
    }

    const { container } = render(<Harness loading />);
    expect(container.querySelector("article > .blueprint-skeleton__overlay")).not.toBeNull();
    await waitFor(() =>
      expect(container.querySelector('[data-testid="status"]')?.textContent).toBe("complete"),
    );
  });
});

afterEach(() => {
  vi.useRealTimers();
});
