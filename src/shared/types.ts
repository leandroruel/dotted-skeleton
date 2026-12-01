/**
 * Geometry primitives used across the library.
 *
 * The public core never exposes `DOMRect` or any live DOM object. Every value
 * here is a plain, serialisable CSS-pixel measurement relative to an origin.
 */

export type Point = {
  x: number;
  y: number;
};

export type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type CornerRadii = {
  topLeft: number;
  topRight: number;
  bottomRight: number;
  bottomLeft: number;
};

export type Geometry = {
  rect: Rect;
  radii?: CornerRadii;
  /** Optional SVG path data used to clip a region. */
  clip?: string;
};

export type PrimitivePhase = "outline" | "structure" | "content";

export type AnimationStatus =
  | "idle"
  | "measuring"
  | "building"
  | "complete"
  | "revealing";
