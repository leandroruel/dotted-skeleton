import type { CornerRadii } from "../../shared/types.js";
import { isTransparentColor } from "../../shared/color.js";
import { isFiniteNumber } from "../../shared/geometry.js";
import type { AnalyzedStyle } from "./types.js";

export { isTransparentColor };

function parsePx(value: string | undefined): number {
  if (!value) return 0;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function parseRadius(value: string | undefined, width: number, height: number): number {
  if (!value) return 0;
  const parts = value.trim().split(/\s+/);
  const parsePart = (part: string | undefined, reference: number): number => {
    if (!part) return 0;
    if (part.endsWith("%")) {
      const fraction = Number.parseFloat(part) / 100;
      return Number.isFinite(fraction) ? fraction * reference : 0;
    }
    return parsePx(part);
  };
  const horizontal = parsePart(parts[0], width);
  const vertical = parsePart(parts[1] ?? parts[0], height);
  return Math.max(0, (horizontal + vertical) / 2);
}

export function readComputedStyle(element: Element): AnalyzedStyle {
  const view = element.ownerDocument.defaultView;
  const computed = view?.getComputedStyle(element);
  const rect = element.getBoundingClientRect();
  const width = isFiniteNumber(rect.width) ? rect.width : 0;
  const height = isFiniteNumber(rect.height) ? rect.height : 0;

  const radii: CornerRadii = {
    topLeft: parseRadius(computed?.borderTopLeftRadius, width, height),
    topRight: parseRadius(computed?.borderTopRightRadius, width, height),
    bottomRight: parseRadius(computed?.borderBottomRightRadius, width, height),
    bottomLeft: parseRadius(computed?.borderBottomLeftRadius, width, height),
  };

  const opacityValue = Number.parseFloat(computed?.opacity ?? "1");
  const lineHeightValue = Number.parseFloat(computed?.lineHeight ?? "");
  const fontSizeValue = Number.parseFloat(computed?.fontSize ?? "");

  return {
    display: computed?.display ?? "block",
    position: computed?.position ?? "static",
    boxSizing: computed?.boxSizing ?? "content-box",
    visibility: computed?.visibility ?? "visible",
    opacity: Number.isFinite(opacityValue) ? opacityValue : 1,
    backgroundColor: computed?.backgroundColor,
    borderTopWidth: parsePx(computed?.borderTopWidth),
    borderRightWidth: parsePx(computed?.borderRightWidth),
    borderBottomWidth: parsePx(computed?.borderBottomWidth),
    borderLeftWidth: parsePx(computed?.borderLeftWidth),
    borderTopStyle: computed?.borderTopStyle ?? "none",
    borderRightStyle: computed?.borderRightStyle ?? "none",
    borderBottomStyle: computed?.borderBottomStyle ?? "none",
    borderLeftStyle: computed?.borderLeftStyle ?? "none",
    borderColor: computed?.borderTopColor,
    borderRadius: radii,
    overflowX: computed?.overflowX ?? "visible",
    overflowY: computed?.overflowY ?? "visible",
    fontSize: Number.isFinite(fontSizeValue) ? fontSizeValue : undefined,
    fontWeight: computed?.fontWeight,
    lineHeight: Number.isFinite(lineHeightValue) ? lineHeightValue : undefined,
    color: computed?.color,
    objectFit: computed?.objectFit,
    aspectRatio: computed?.aspectRatio,
  };
}
