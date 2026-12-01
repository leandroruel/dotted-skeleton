import { vi } from "vitest";
import type { Rect } from "../../src/shared/types.js";

export type ViewportRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function domRect(rect: ViewportRect): DOMRect {
  return {
    x: rect.x,
    y: rect.y,
    left: rect.x,
    top: rect.y,
    width: rect.width,
    height: rect.height,
    right: rect.x + rect.width,
    bottom: rect.y + rect.height,
    toJSON: () => rect,
  } as DOMRect;
}

export function mockViewportRect(element: Element, rect: ViewportRect): void {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(domRect(rect));
}

export function mockTextRects(textRects: Map<string, ViewportRect[]>): void {
  vi.spyOn(document, "createRange").mockImplementation(() => {
    let text = "";
    return {
      selectNodeContents(node: Node) {
        text = node.textContent ?? "";
        return undefined;
      },
      getClientRects() {
        const rects = textRects.get(text) ?? [];
        return {
          length: rects.length,
          item: (index: number) => (rects[index] ? domRect(rects[index] as ViewportRect) : null),
          [Symbol.iterator]: function* iterator() {
            for (const rect of rects) yield domRect(rect);
          },
        } as unknown as DOMRectList;
      },
      detach() {},
    } as unknown as Range;
  });
}

export function relative(rect: ViewportRect, origin: ViewportRect): Rect {
  return {
    x: rect.x - origin.x,
    y: rect.y - origin.y,
    width: rect.width,
    height: rect.height,
  };
}
