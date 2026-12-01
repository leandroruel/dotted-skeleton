import type { Point, PrimitivePhase, Rect } from "../../shared/types.js";
import type { DotRole } from "../ir/primitives.js";

export type DraftBase = {
  phase: PrimitivePhase;
  priority: number;
  bounds: Rect;
};

export type DotDraft = DraftBase & {
  type: "dot";
  x: number;
  y: number;
  radius: number;
  role: DotRole;
};

export type PathDraft = DraftBase & {
  type: "dotted-path";
  path: string;
  spacing: number;
  radius: number;
  length: number;
};

export type LineDraft = DraftBase & {
  type: "dotted-line";
  x: number;
  y: number;
  width: number;
  spacing: number;
  radius: number;
  length: number;
};

export type RegionDraft = DraftBase & {
  type: "dot-region";
  inset: number;
  spacing: number;
  radius: number;
  clipPath?: string;
  role: "grid" | "detail" | "background";
  align?: "root" | "region";
};

export type ShapeDraft = DraftBase & {
  type: "shape-outline";
  path: string;
  strokeWidth: number;
};

export type PrimitiveDraft = DotDraft | PathDraft | LineDraft | RegionDraft | ShapeDraft;

export type DotPosition = Point;
