import {
  hasArea,
  intersectRects,
  rectFromDOMRect,
  unionRects,
} from "../../shared/geometry.js";
import type { Rect } from "../../shared/types.js";
import type { TextFragment, TextLine } from "./types.js";

const MERGE_GAP_FACTOR = 2;

function verticalOverlap(a: Rect, b: Rect): number {
  const top = Math.max(a.y, b.y);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  return Math.max(0, bottom - top);
}

function sameLine(a: Rect, b: Rect, tolerance: number): boolean {
  const overlap = verticalOverlap(a, b);
  const smallerHeight = Math.max(1, Math.min(a.height, b.height));
  if (overlap >= smallerHeight * 0.5) return true;
  const centerA = a.y + a.height / 2;
  const centerB = b.y + b.height / 2;
  return Math.abs(centerA - centerB) <= Math.max(tolerance, smallerHeight * 0.25);
}

/**
 * Groups inline text fragments into visual lines and splits a line into
 * multiple segments whenever the horizontal gap is too large to be part of
 * the same text run (for example two columns inside one flex container).
 */
export function groupTextFragments(
  fragments: readonly TextFragment[],
  tolerance = 2,
): TextLine[] {
  const sorted = fragments
    .filter((fragment) => hasArea(fragment))
    .map((fragment) => ({ ...fragment }))
    .sort((a, b) => a.y - b.y || a.x - b.x);

  const lineGroups: Rect[][] = [];

  for (const fragment of sorted) {
    let target: Rect[] | undefined;
    for (const group of lineGroups) {
      const reference = unionRects(group);
      if (sameLine(reference, fragment, tolerance)) {
        target = group;
        break;
      }
    }
    if (target) {
      target.push(fragment);
    } else {
      lineGroups.push([fragment]);
    }
  }

  const lines: TextLine[] = [];

  for (const group of lineGroups) {
    const ordered = [...group].sort((a, b) => a.x - b.x);
    let segment: Rect[] = [];
    let current: Rect | undefined;

    const flush = (): void => {
      if (segment.length === 0) return;
      const merged = unionRects(segment);
      if (hasArea(merged)) {
        lines.push({
          x: merged.x,
          y: merged.y,
          width: merged.width,
          height: merged.height,
          baseline: merged.y + merged.height,
        });
      }
      segment = [];
    };

    for (const fragment of ordered) {
      if (!current) {
        current = fragment;
        segment.push(fragment);
        continue;
      }
      const maxGap = Math.max(
        MERGE_GAP_FACTOR * Math.max(current.height, fragment.height),
        tolerance,
      );
      const gap = fragment.x - (current.x + current.width);
      if (gap <= maxGap) {
        segment.push(fragment);
        current = unionRects([current, fragment]);
      } else {
        flush();
        current = fragment;
        segment.push(fragment);
      }
    }
    flush();
  }

  return lines.sort((a, b) => a.y - b.y || a.x - b.x);
}

function collectDirectTextNodes(element: Element): Text[] {
  const nodes: Text[] = [];
  for (let index = 0; index < element.childNodes.length; index += 1) {
    const child = element.childNodes[index];
    if (child && child.nodeType === 3) {
      const text = child.textContent ?? "";
      if (text.trim().length > 0) {
        nodes.push(child as Text);
      }
    }
  }
  return nodes;
}

/**
 * Reads the real line boxes of the element's direct text nodes using Range.
 * No literal text is stored or returned.
 */
export function analyzeElementText(
  element: Element,
  origin: { x: number; y: number },
  clip: Rect,
): TextLine[] {
  const document = element.ownerDocument;
  const textNodes = collectDirectTextNodes(element);
  if (textNodes.length === 0) return [];

  const fragments: TextFragment[] = [];

  for (const textNode of textNodes) {
    const range = document.createRange();
    try {
      range.selectNodeContents(textNode);
      const rects = range.getClientRects();
      for (let index = 0; index < rects.length; index += 1) {
        const domRect = rects.item(index);
        if (!domRect) continue;
        const relative = rectFromDOMRect(domRect, origin.x, origin.y);
        if (!hasArea(relative)) continue;
        const clipped = intersectRects(relative, clip);
        if (hasArea(clipped)) {
          fragments.push(clipped);
        }
      }
    } catch {
      // Range measurement can fail on detached nodes. One bad text node must
      // not abort the whole snapshot.
    } finally {
      if (typeof range.detach === "function") {
        range.detach();
      }
    }
  }

  return groupTextFragments(fragments, 2);
}
