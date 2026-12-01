/**
 * blueprint-skeleton
 *
 * Public entry point. Keep this surface small: the component, the advanced
 * hook, the resolved option helpers and the public types.
 */

export { BlueprintSkeleton } from "./react/BlueprintSkeleton.js";
export type { BlueprintSkeletonProps } from "./react/BlueprintSkeleton.js";

export { useBlueprint } from "./react/use-blueprint.js";
export type {
  UseBlueprintOptions,
  UseBlueprintResult,
} from "./react/use-blueprint.js";

export {
  DEFAULTS,
  animationSignature,
  geometrySignature,
  resolveOptions,
} from "./shared/defaults.js";
export type {
  BlueprintAnimationOptions,
  BlueprintOptions,
  BlueprintRevealMode,
  BlueprintRevealOptions,
  BlueprintSequence,
  ResolvedAnimationOptions,
  ResolvedBlueprintOptions,
  ResolvedRevealOptions,
} from "./shared/defaults.js";

export { validateOptions } from "./shared/validators.js";

export type { AnimationStatus, Point, Rect } from "./shared/types.js";

export { BlueprintSvg } from "./renderer-svg/BlueprintSvg.js";
export type { BlueprintSvgProps } from "./renderer-svg/BlueprintSvg.js";
export type {
  BlueprintPrimitive,
  BlueprintRenderable,
  BlueprintStats,
} from "./core/ir/primitives.js";
