import type { CornerRadii, Point, Rect } from "./types.js";

export const EPSILON = 0.01;

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function roundTo(value: number, precision = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

export function formatNumber(value: number, precision = 2): string {
  return String(roundTo(value, precision));
}

export function normalizeRect(rect: Partial<Rect>): Rect {
  const x = isFiniteNumber(rect.x) ? rect.x : 0;
  const y = isFiniteNumber(rect.y) ? rect.y : 0;
  const width = isFiniteNumber(rect.width) && rect.width > 0 ? rect.width : 0;
  const height = isFiniteNumber(rect.height) && rect.height > 0 ? rect.height : 0;
  return { x, y, width, height };
}

export function rectFromDOMRect(
  domRect: Pick<DOMRectReadOnly, "left" | "top" | "width" | "height">,
  originX: number,
  originY: number,
): Rect {
  return normalizeRect({
    x: domRect.left - originX,
    y: domRect.top - originY,
    width: domRect.width,
    height: domRect.height,
  });
}

export function rectArea(rect: Rect): number {
  return Math.max(0, rect.width) * Math.max(0, rect.height);
}

export function hasArea(rect: Rect, epsilon = EPSILON): boolean {
  return rect.width > epsilon && rect.height > epsilon;
}

export function isRectVisibleWithin(rect: Rect, clip: Rect | undefined, epsilon = EPSILON): boolean {
  const intersection = clip ? intersectRects(rect, clip) : rect;
  return hasArea(intersection, epsilon);
}

export function intersectRects(a: Rect, b: Rect): Rect {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  if (right <= x || bottom <= y) {
    return { x, y, width: 0, height: 0 };
  }
  return { x, y, width: right - x, height: bottom - y };
}

export function unionRects(rects: readonly Rect[]): Rect {
  if (rects.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const rect of rects) {
    left = Math.min(left, rect.x);
    top = Math.min(top, rect.y);
    right = Math.max(right, rect.x + rect.width);
    bottom = Math.max(bottom, rect.y + rect.height);
  }
  if (!Number.isFinite(left) || !Number.isFinite(top)) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export function insetRect(rect: Rect, inset: number): Rect {
  const amount = Math.max(0, inset);
  return normalizeRect({
    x: rect.x + amount,
    y: rect.y + amount,
    width: rect.width - amount * 2,
    height: rect.height - amount * 2,
  });
}

export function rectCenter(rect: Rect): Point {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

export function distance(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function normalizeRadii(radii: Partial<CornerRadii> | undefined): CornerRadii {
  return {
    topLeft: isFiniteNumber(radii?.topLeft) && radii.topLeft > 0 ? radii.topLeft : 0,
    topRight: isFiniteNumber(radii?.topRight) && radii.topRight > 0 ? radii.topRight : 0,
    bottomRight:
      isFiniteNumber(radii?.bottomRight) && radii.bottomRight > 0 ? radii.bottomRight : 0,
    bottomLeft: isFiniteNumber(radii?.bottomLeft) && radii.bottomLeft > 0 ? radii.bottomLeft : 0,
  };
}

/**
 * Limits corner radii so the four arcs never overlap.
 * Mirrors the CSS rule that adjacent radii may not exceed the edge length.
 */
export function clampRadii(radii: CornerRadii | undefined, rect: Rect): CornerRadii {
  const result = normalizeRadii(radii);
  const width = Math.max(0, rect.width);
  const height = Math.max(0, rect.height);

  const scaleEdge = (
    first: keyof CornerRadii,
    second: keyof CornerRadii,
    edge: number,
  ): void => {
    const sum = result[first] + result[second];
    if (sum > edge && sum > 0) {
      const factor = edge / sum;
      result[first] *= factor;
      result[second] *= factor;
    }
  };

  scaleEdge("topLeft", "topRight", width);
  scaleEdge("bottomLeft", "bottomRight", width);
  scaleEdge("topLeft", "bottomLeft", height);
  scaleEdge("topRight", "bottomRight", height);

  return result;
}

function arcPoint(center: Point, radius: number, cos: number, sin: number): Point {
  return { x: center.x + radius * cos, y: center.y + radius * sin };
}

const COS_45 = Math.SQRT1_2;

/**
 * Returns one anchor point per corner, placed on the middle of the rounded
 * corner arc. For square corners the point is the actual box vertex.
 */
export function cornerAnchorPoints(rect: Rect, radii: CornerRadii | undefined): Point[] {
  const r = clampRadii(radii, rect);
  const topLeft = { x: rect.x + r.topLeft, y: rect.y + r.topLeft };
  const topRight = { x: rect.x + rect.width - r.topRight, y: rect.y + r.topRight };
  const bottomRight = {
    x: rect.x + rect.width - r.bottomRight,
    y: rect.y + rect.height - r.bottomRight,
  };
  const bottomLeft = { x: rect.x + r.bottomLeft, y: rect.y + rect.height - r.bottomLeft };

  return [
    arcPoint(topLeft, r.topLeft, -COS_45, -COS_45),
    arcPoint(topRight, r.topRight, COS_45, -COS_45),
    arcPoint(bottomRight, r.bottomRight, COS_45, COS_45),
    arcPoint(bottomLeft, r.bottomLeft, -COS_45, COS_45),
  ];
}

export function roundedRectPath(rect: Rect, radii?: CornerRadii): string {
  const r = clampRadii(radii, rect);
  const { x, y, width, height } = rect;
  const parts: string[] = [];

  parts.push(`M${formatNumber(x + r.topLeft)},${formatNumber(y)}`);
  parts.push(`H${formatNumber(x + width - r.topRight)}`);
  if (r.topRight > 0) {
    parts.push(
      `A${formatNumber(r.topRight)},${formatNumber(r.topRight)} 0 0 1 ${formatNumber(
        x + width,
      )},${formatNumber(y + r.topRight)}`,
    );
  }
  parts.push(`V${formatNumber(y + height - r.bottomRight)}`);
  if (r.bottomRight > 0) {
    parts.push(
      `A${formatNumber(r.bottomRight)},${formatNumber(r.bottomRight)} 0 0 1 ${formatNumber(
        x + width - r.bottomRight,
      )},${formatNumber(y + height)}`,
    );
  }
  parts.push(`H${formatNumber(x + r.bottomLeft)}`);
  if (r.bottomLeft > 0) {
    parts.push(
      `A${formatNumber(r.bottomLeft)},${formatNumber(r.bottomLeft)} 0 0 1 ${formatNumber(x)},${formatNumber(
        y + height - r.bottomLeft,
      )}`,
    );
  }
  parts.push(`V${formatNumber(y + r.topLeft)}`);
  if (r.topLeft > 0) {
    parts.push(
      `A${formatNumber(r.topLeft)},${formatNumber(r.topLeft)} 0 0 1 ${formatNumber(
        x + r.topLeft,
      )},${formatNumber(y)}`,
    );
  }
  parts.push("Z");
  return parts.join(" ");
}

export function circlePath(center: Point, radius: number): string {
  const r = Math.max(0, radius);
  return [
    `M${formatNumber(center.x - r)},${formatNumber(center.y)}`,
    `A${formatNumber(r)},${formatNumber(r)} 0 1 0 ${formatNumber(center.x + r)},${formatNumber(
      center.y,
    )}`,
    `A${formatNumber(r)},${formatNumber(r)} 0 1 0 ${formatNumber(center.x - r)},${formatNumber(
      center.y,
    )}`,
    "Z",
  ].join(" ");
}

export function ellipsePath(rect: Rect): string {
  const center = rectCenter(rect);
  const rx = Math.max(0, rect.width / 2);
  const ry = Math.max(0, rect.height / 2);
  return [
    `M${formatNumber(center.x - rx)},${formatNumber(center.y)}`,
    `A${formatNumber(rx)},${formatNumber(ry)} 0 1 0 ${formatNumber(center.x + rx)},${formatNumber(
      center.y,
    )}`,
    `A${formatNumber(rx)},${formatNumber(ry)} 0 1 0 ${formatNumber(center.x - rx)},${formatNumber(
      center.y,
    )}`,
    "Z",
  ].join(" ");
}

/** Approximate perimeter of a rounded rectangle, used for dot budgets. */
export function roundedRectPerimeter(rect: Rect, radii?: CornerRadii): number {
  const r = clampRadii(radii, rect);
  const straight =
    2 * Math.max(0, rect.width - r.topLeft - r.topRight) +
    2 * Math.max(0, rect.height - r.topRight - r.bottomRight) +
    2 * Math.max(0, rect.width - r.bottomLeft - r.bottomRight) +
    2 * Math.max(0, rect.height - r.topLeft - r.bottomLeft);
  const arcs = (Math.PI / 2) * (r.topLeft + r.topRight + r.bottomRight + r.bottomLeft);
  return straight + arcs;
}

export function pathLengthApproximation(rect: Rect, radii?: CornerRadii): number {
  return Math.max(roundedRectPerimeter(rect, radii), 1);
}
