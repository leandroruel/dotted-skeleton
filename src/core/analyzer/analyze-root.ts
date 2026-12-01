import {
  hasArea,
  intersectRects,
  normalizeRect,
  rectFromDOMRect,
  roundTo,
} from "../../shared/geometry.js";
import type { Rect } from "../../shared/types.js";
import { classifyElementSignals } from "./classify-element.js";
import { analyzeElementText } from "./analyze-text.js";
import type {
  AnalyzedNode,
  AnalyzeOptions,
  BlueprintSnapshot,
} from "./types.js";
import { traverseElements } from "./traverse-elements.js";
import {
  clipRectForText,
  findClipRect,
  isElementRenderable,
  isInteractiveElement,
} from "./visibility.js";

function rectsEqual(a: Rect, b: Rect): boolean {
  return (
    Math.abs(a.x - b.x) < 0.01 &&
    Math.abs(a.y - b.y) < 0.01 &&
    Math.abs(a.width - b.width) < 0.01 &&
    Math.abs(a.height - b.height) < 0.01
  );
}

function hasDirectText(element: Element): boolean {
  for (let index = 0; index < element.childNodes.length; index += 1) {
    const child = element.childNodes[index];
    if (child && child.nodeType === 3 && (child.textContent ?? "").trim().length > 0) {
      return true;
    }
  }
  return false;
}

function emptySnapshot(width: number, height: number, diagnostics: string[]): BlueprintSnapshot {
  return {
    width,
    height,
    nodes: [],
    capturedAt: Date.now(),
    diagnostics,
  };
}

/**
 * Captures a deterministic, React-free geometric snapshot of the rendered DOM.
 *
 * All coordinates are CSS pixels relative to the root's border box. The
 * analyzer never reads React internals and never stores user text.
 */
export function analyzeRoot(
  root: HTMLElement,
  options: AnalyzeOptions = {},
): BlueprintSnapshot {
  if (!root || typeof root.getBoundingClientRect !== "function") {
    throw new TypeError("analyzeRoot expects a DOM element root.");
  }

  const annotation = root.getAttribute("data-blueprint");
  if (annotation?.trim().toLowerCase() === "ignore") {
    return emptySnapshot(0, 0, ["The root element is annotated with data-blueprint=\"ignore\"."]);
  }

  const rootDOMRect = root.getBoundingClientRect();
  const rootBox = normalizeRect({
    x: 0,
    y: 0,
    width: rootDOMRect.width,
    height: rootDOMRect.height,
  });

  if (!hasArea(rootBox)) {
    return emptySnapshot(rootBox.width, rootBox.height, [
      "The analysed root has zero width or height; no blueprint was generated.",
    ]);
  }

  const origin = { x: rootDOMRect.left, y: rootDOMRect.top };
  const { entries, getStyle } = traverseElements(root, options);
  const ids = new Map<Element, string>();
  const nodes: AnalyzedNode[] = [];
  const diagnostics: string[] = [];

  for (const entry of entries) {
    const { element, depth, style } = entry;
    const relative = rectFromDOMRect(element.getBoundingClientRect(), origin.x, origin.y);
    const ancestorClip =
      element === root
        ? rootBox
        : findClipRect(element, root, rootBox, getStyle, origin);
    const geometryRect = intersectRects(relative, ancestorClip);
    const clipped = !rectsEqual(geometryRect, relative);

    const role = element.getAttribute("role");
    const classification = classifyElementSignals({
      tagName: element.tagName,
      role,
      annotation: element.getAttribute("data-blueprint"),
      inputType: element.getAttribute("type"),
      hasText: hasDirectText(element),
      hasElementChildren: element.children.length > 0,
    });

    const renderable =
      !classification.ignored &&
      isElementRenderable(element, style, geometryRect, {
        includeHidden: options.includeHidden,
        ignoreVisibilityHidden: options.ignoreVisibilityHidden,
      });

    const tag = element.tagName.toLowerCase();
    const canContainText = classification.kind !== "image" && tag !== "svg";

    let textLines;
    if (renderable && canContainText) {
      const textClip = clipRectForText(relative, style, ancestorClip);
      textLines = analyzeElementText(element, origin, textClip);
      if (textLines.length === 0) textLines = undefined;
    }

    const parent = element.parentElement;
    const parentId = parent ? ids.get(parent) : undefined;

    const node: AnalyzedNode = {
      id: `n${nodes.length}`,
      ...(parentId ? { parentId } : {}),
      tagName: tag,
      ...(role ? { role } : {}),
      kind: classification.kind,
      ...(classification.annotation ? { annotation: classification.annotation } : {}),
      geometry: {
        rect: geometryRect,
        radii: style.borderRadius,
      },
      ...(textLines ? { textLines } : {}),
      style,
      flags: {
        ignored: !renderable,
        clipped,
        visible: renderable,
        interactive: isInteractiveElement(element),
      },
      depth,
      order: nodes.length,
    };

    ids.set(element, node.id);
    nodes.push(node);

    if (!renderable) {
      diagnostics.push(
        `Skipped ${tag}#${node.id}: hidden, empty, or excluded by annotation.`,
      );
    }
  }

  if (rootBox.width <= 0 || rootBox.height <= 0) {
    return emptySnapshot(roundTo(rootBox.width, 3), roundTo(rootBox.height, 3), diagnostics);
  }

  const visibleCount = nodes.reduce((total, node) => total + (node.flags.visible ? 1 : 0), 0);
  if (options.debug) {
    diagnostics.push(`Analyzed ${nodes.length} elements, ${visibleCount} visible.`);
  }

  return {
    width: roundTo(rootBox.width, 3),
    height: roundTo(rootBox.height, 3),
    nodes,
    capturedAt: Date.now(),
    ...(diagnostics.length > 0 ? { diagnostics } : {}),
  };
}
