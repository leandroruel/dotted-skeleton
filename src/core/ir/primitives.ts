import type { Point, PrimitivePhase, Rect } from "../../shared/types.js";

export type DotRole =
  | "grid"
  | "anchor"
  | "detail"
  | "outline"
  | "text"
  | "background";

export type PrimitiveBase = {
  id: string;
  phase: PrimitivePhase;
  order: number;
  bounds: Rect;
};

export type DotPrimitive = PrimitiveBase & {
  type: "dot";
  x: number;
  y: number;
  radius: number;
  role: DotRole;
};

export type DottedPathPrimitive = PrimitiveBase & {
  type: "dotted-path";
  path: string;
  spacing: number;
  radius: number;
  /** Approximate path length in CSS pixels, used for budgets and tests. */
  length: number;
};

export type DottedLinePrimitive = PrimitiveBase & {
  type: "dotted-line";
  x: number;
  y: number;
  width: number;
  spacing: number;
  radius: number;
  length: number;
};

export type DotRegionPrimitive = PrimitiveBase & {
  type: "dot-region";
  dots: readonly Point[];
  clipPath?: string;
  spacing: number;
  radius: number;
  role: "grid" | "detail" | "background";
};

export type ShapeOutlinePrimitive = PrimitiveBase & {
  type: "shape-outline";
  path: string;
  strokeWidth: number;
};

export type BlueprintPrimitive =
  | DotPrimitive
  | DottedPathPrimitive
  | DottedLinePrimitive
  | DotRegionPrimitive
  | ShapeOutlinePrimitive;

export type BlueprintStats = {
  dots: number;
  primitives: number;
  simplified: boolean;
  droppedPrimitives: number;
};

export type BlueprintRenderable = {
  width: number;
  height: number;
  primitives: BlueprintPrimitive[];
  stats: BlueprintStats;
};
