import { clamp, isFiniteNumber } from "./geometry.js";

export type BlueprintSequence = "top-down" | "left-right" | "center-out" | "random";

export type BlueprintRevealMode = "fade" | "blueprint-to-content";

export type BlueprintRevealOptions = {
  enabled?: boolean;
  durationMs?: number;
  mode?: BlueprintRevealMode;
};

export type BlueprintAnimationOptions = {
  enabled?: boolean;
  durationMs?: number;
  sequence?: BlueprintSequence;
  staggerMs?: number;
  phaseDelayMs?: number;
  seed?: string | number;
  reveal?: BlueprintRevealOptions;
};

export type BlueprintOptions = {
  dotSpacing?: number;
  dotRadius?: number;
  borderSpacing?: number;
  cornerRadius?: number;
  cornerMarkers?: boolean;
  backgroundGrid?: boolean;
  color?: string;
  mutedColor?: string;
  accentColor?: string;
  opacity?: number;
  maxDots?: number;
  maxPrimitives?: number;
  animation?: BlueprintAnimationOptions;
};

export type ResolvedRevealOptions = {
  enabled: boolean;
  durationMs: number;
  mode: BlueprintRevealMode;
};

export type ResolvedAnimationOptions = {
  enabled: boolean;
  durationMs: number;
  sequence: BlueprintSequence;
  staggerMs: number;
  phaseDelayMs: number;
  seed: string | number;
  reveal: ResolvedRevealOptions;
};

export type ResolvedBlueprintOptions = {
  dotSpacing: number;
  dotRadius: number;
  borderSpacing: number;
  cornerRadius: number;
  cornerMarkers: boolean;
  backgroundGrid: boolean;
  color: string;
  mutedColor: string;
  accentColor: string;
  opacity: number;
  maxDots: number;
  maxPrimitives: number;
  animation: ResolvedAnimationOptions;
};

export const DEFAULTS = {
  dotSpacing: 7,
  dotRadius: 1.15,
  borderSpacing: 5,
  cornerRadius: 2.2,
  cornerMarkers: true,
  backgroundGrid: false,
  color: "currentColor",
  mutedColor: "currentColor",
  accentColor: "currentColor",
  opacity: 0.78,
  maxDots: 8_000,
  maxPrimitives: 1_500,
  animation: {
    enabled: true,
    durationMs: 900,
    sequence: "top-down",
    staggerMs: 8,
    phaseDelayMs: 24,
    seed: 1,
    reveal: {
      enabled: false,
      durationMs: 260,
      mode: "fade",
    },
  },
} as const satisfies ResolvedBlueprintOptions;

const SEQUENCES: readonly BlueprintSequence[] = [
  "top-down",
  "left-right",
  "center-out",
  "random",
];

const REVEAL_MODES: readonly BlueprintRevealMode[] = ["fade", "blueprint-to-content"];

function positive(value: unknown, fallback: number): number {
  return isFiniteNumber(value) && value > 0 ? value : fallback;
}

function nonNegative(value: unknown, fallback: number): number {
  return isFiniteNumber(value) && value >= 0 ? value : fallback;
}

function integer(value: unknown, fallback: number): number {
  return isFiniteNumber(value) ? Math.max(1, Math.floor(value)) : fallback;
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

/**
 * Normalises user options into a fully resolved object. Invalid numeric values
 * are clamped to safe defaults instead of throwing, so a malformed option can
 * never take down the app. Use `validateOptions` to surface those mistakes.
 */
export function resolveOptions(options?: BlueprintOptions): ResolvedBlueprintOptions {
  const animation = options?.animation;
  const reveal = animation?.reveal;
  const requestedSequence = animation?.sequence ?? DEFAULTS.animation.sequence;
  const requestedRevealMode = reveal?.mode ?? DEFAULTS.animation.reveal.mode;

  return {
    dotSpacing: positive(options?.dotSpacing, DEFAULTS.dotSpacing),
    dotRadius: nonNegative(options?.dotRadius, DEFAULTS.dotRadius),
    borderSpacing: positive(options?.borderSpacing, DEFAULTS.borderSpacing),
    cornerRadius: nonNegative(options?.cornerRadius, DEFAULTS.cornerRadius),
    cornerMarkers: options?.cornerMarkers ?? DEFAULTS.cornerMarkers,
    backgroundGrid: options?.backgroundGrid ?? DEFAULTS.backgroundGrid,
    color: stringOr(options?.color, DEFAULTS.color),
    mutedColor: stringOr(options?.mutedColor, DEFAULTS.mutedColor),
    accentColor: stringOr(options?.accentColor, DEFAULTS.accentColor),
    opacity: clamp(
      isFiniteNumber(options?.opacity) ? options.opacity : DEFAULTS.opacity,
      0,
      1,
    ),
    maxDots: integer(options?.maxDots, DEFAULTS.maxDots),
    maxPrimitives: integer(options?.maxPrimitives, DEFAULTS.maxPrimitives),
    animation: {
      enabled: animation?.enabled ?? DEFAULTS.animation.enabled,
      durationMs: nonNegative(animation?.durationMs, DEFAULTS.animation.durationMs),
      sequence: SEQUENCES.includes(requestedSequence)
        ? requestedSequence
        : DEFAULTS.animation.sequence,
      staggerMs: nonNegative(animation?.staggerMs, DEFAULTS.animation.staggerMs),
      phaseDelayMs: nonNegative(animation?.phaseDelayMs, DEFAULTS.animation.phaseDelayMs),
      seed:
        typeof animation?.seed === "string" || isFiniteNumber(animation?.seed)
          ? animation.seed
          : DEFAULTS.animation.seed,
      reveal: {
        enabled: reveal?.enabled ?? DEFAULTS.animation.reveal.enabled,
        durationMs: nonNegative(reveal?.durationMs, DEFAULTS.animation.reveal.durationMs),
        mode: REVEAL_MODES.includes(requestedRevealMode)
          ? requestedRevealMode
          : DEFAULTS.animation.reveal.mode,
      },
    },
  };
}

/**
 * Only geometry-related options require re-measuring and regenerating the
 * blueprint. Colour and animation changes can reuse the last snapshot.
 */
export function geometrySignature(options: ResolvedBlueprintOptions): string {
  return [
    options.dotSpacing,
    options.dotRadius,
    options.borderSpacing,
    options.cornerRadius,
    options.cornerMarkers,
    options.backgroundGrid,
    options.maxDots,
    options.maxPrimitives,
  ].join("|");
}

export function animationSignature(options: ResolvedBlueprintOptions): string {
  const animation = options.animation;
  return [
    animation.enabled,
    animation.durationMs,
    animation.sequence,
    animation.staggerMs,
    animation.phaseDelayMs,
    String(animation.seed),
    animation.reveal.enabled,
    animation.reveal.durationMs,
    animation.reveal.mode,
  ].join("|");
}
