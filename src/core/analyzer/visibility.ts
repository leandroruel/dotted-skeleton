import {
  hasArea,
  intersectRects,
  isRectVisibleWithin,
  normalizeRect,
  rectFromDOMRect,
} from "../../shared/geometry.js";
import type { Rect } from "../../shared/types.js";
import type { AnalyzedStyle } from "./types.js";

const CLIPPING_OVERFLOW = new Set(["hidden", "clip", "auto", "scroll"]);

export function styleClipsOverflow(style: Pick<AnalyzedStyle, "overflowX" | "overflowY">): boolean {
  return CLIPPING_OVERFLOW.has(style.overflowX) || CLIPPING_OVERFLOW.has(style.overflowY);
}

export function isElementRenderable(
  element: Element,
  style: AnalyzedStyle,
  rect: Rect,
  options: { includeHidden?: boolean; ignoreVisibilityHidden?: boolean } = {},
): boolean {
  if (style.display === "none") return false;
  if (element.hasAttribute("hidden")) return false;
  if (!hasArea(rect)) return false;

  if (!options.includeHidden) {
    if (!options.ignoreVisibilityHidden) {
      if (style.visibility === "hidden" || style.visibility === "collapse") return false;
    }
    if (style.opacity <= 0) return false;
  }

  return true;
}

/**
 * Computes the rectangular clip imposed by clipping ancestors up to (and
 * including) the analysed root. Rounded clipping is handled later by the SVG
 * renderer; this pass only needs to know which parts of the tree are visible.
 */
export function findClipRect(
  element: Element,
  root: Element,
  rootRect: Rect,
  getStyle: (element: Element) => AnalyzedStyle,
  rootOrigin: { x: number; y: number },
): Rect {
  let clip: Rect = {
    x: 0,
    y: 0,
    width: Math.max(0, rootRect.width),
    height: Math.max(0, rootRect.height),
  };

  let current: Element | null = element.parentElement;
  while (current) {
    if (current === root || root.contains(current)) {
      const style = getStyle(current);
      if (styleClipsOverflow(style)) {
        const domRect = current.getBoundingClientRect();
        const relative = rectFromDOMRect(domRect, rootOrigin.x, rootOrigin.y);
        clip = intersectRects(clip, relative);
        if (!hasArea(clip)) return normalizeRect(clip);
      }
    }
    if (current === root) break;
    current = current.parentElement;
  }

  return clip;
}

export function isInteractiveElement(element: Element): boolean {
  if (element.matches("button, a[href], input, select, textarea, summary")) return true;
  const role = element.getAttribute("role");
  if (
    role &&
    [
      "button",
      "link",
      "checkbox",
      "radio",
      "switch",
      "tab",
      "menuitem",
      "textbox",
      "searchbox",
      "combobox",
      "slider",
      "spinbutton",
    ].includes(role)
  ) {
    return true;
  }
  if (element.hasAttribute("tabindex")) return true;
  return false;
}

export function clipRectForText(
  ownRect: Rect,
  style: AnalyzedStyle,
  ancestorClip: Rect,
): Rect {
  if (!styleClipsOverflow(style)) return ancestorClip;
  return intersectRects(ancestorClip, ownRect);
}

export function isVisibleWithinClip(rect: Rect, clip: Rect): boolean {
  return isRectVisibleWithin(rect, clip);
}
