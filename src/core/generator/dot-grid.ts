import { hasArea, insetRect } from "../../shared/geometry.js";
import type { Point, Rect } from "../../shared/types.js";

export type DotGridOptions = {
  spacing: number;
  radius: number;
  offsetX?: number;
  offsetY?: number;
  inset?: number;
  maxDots?: number;
  align?: "root" | "region";
};

type Axis = { start: number; count: number };

function axisPositions(
  origin: number,
  length: number,
  spacing: number,
  align: "root" | "region",
  offset: number,
): Axis {
  if (length <= 0) return { start: origin, count: 0 };

  if (align === "region") {
    const count = Math.max(1, Math.floor(length / spacing));
    const occupied = (count - 1) * spacing;
    return { start: origin + (length - occupied) / 2, count };
  }

  const start = Math.ceil((origin - offset) / spacing) * spacing + offset;
  const end = origin + length;
  if (start > end + 0.001) return { start, count: 0 };
  return { start, count: Math.floor((end - start) / spacing + 0.001) + 1 };
}

function resolveRegion(bounds: Rect, options: DotGridOptions): Rect {
  const inset = options.inset ?? Math.max(0, options.radius * 2);
  return inset >= 0 ? insetRect(bounds, inset) : bounds;
}

/**
 * Estimates how many dots a grid would produce without materialising them.
 * Callers use this to grow spacing before allocating large arrays.
 */
export function estimateDotGrid(bounds: Rect, options: DotGridOptions): number {
  const spacing = Math.max(0.5, options.spacing);
  const region = resolveRegion(bounds, options);
  if (!hasArea(region)) return 0;
  const align = options.align ?? "root";
  const horizontal = axisPositions(
    region.x,
    region.width,
    spacing,
    align,
    options.offsetX ?? 0,
  );
  const vertical = axisPositions(
    region.y,
    region.height,
    spacing,
    align,
    options.offsetY ?? 0,
  );
  return Math.max(0, horizontal.count * vertical.count);
}

/**
 * Generates a deterministic dot grid aligned either to the root origin or to
 * the region's own centre. Surrounding rounded clipping is handled by the SVG
 * renderer using `clipPath`.
 */
export function generateDotGrid(bounds: Rect, options: DotGridOptions): Point[] {
  const spacing = Math.max(0.5, options.spacing);
  const region = resolveRegion(bounds, options);
  if (!hasArea(region)) return [];

  const align = options.align ?? "root";
  const horizontal = axisPositions(
    region.x,
    region.width,
    spacing,
    align,
    options.offsetX ?? 0,
  );
  const vertical = axisPositions(
    region.y,
    region.height,
    spacing,
    align,
    options.offsetY ?? 0,
  );

  const maxDots = options.maxDots ?? Number.POSITIVE_INFINITY;
  if (maxDots <= 0) return [];

  const dots: Point[] = [];
  for (let row = 0; row < vertical.count; row += 1) {
    const y = vertical.start + row * spacing;
    for (let column = 0; column < horizontal.count; column += 1) {
      if (dots.length >= maxDots) return dots;
      dots.push({ x: horizontal.start + column * spacing, y });
    }
  }
  return dots;
}
