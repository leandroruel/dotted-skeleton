// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BlueprintSkeleton } from "../../src/index.js";

describe("server rendering", () => {
  it("imports and renders without browser globals", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");

    const html = renderToString(
      <BlueprintSkeleton loading loadingLabel="Loading card">
        <article data-blueprint="container">Real content</article>
      </BlueprintSkeleton>,
    );

    expect(html).toContain("blueprint-skeleton--loading");
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("blueprint-skeleton__content");
    expect(html).toContain("visibility:hidden");
    expect(html).toContain("Loading card");
    // No snapshot exists on the server, so no overlay is emitted.
    expect(html).not.toContain("blueprint-skeleton__overlay");
    expect(html).not.toContain("<svg");
  });

  it("renders visible content when not loading", () => {
    const html = renderToString(
      <BlueprintSkeleton loading={false}>
        <article>Ready</article>
      </BlueprintSkeleton>,
    );
    expect(html).toContain("Ready");
    expect(html).toContain("blueprint-skeleton--ready");
    expect(html).not.toContain('role="status"');
  });
});
