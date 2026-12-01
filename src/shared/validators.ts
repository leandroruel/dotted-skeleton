import type { BlueprintOptions, BlueprintSequence } from "./defaults.js";
import { isFiniteNumber } from "./geometry.js";

const VALID_SEQUENCES: readonly BlueprintSequence[] = [
  "top-down",
  "left-right",
  "center-out",
  "random",
];

/**
 * Returns human-readable validation messages. It never throws so callers can
 * choose between warning in development and continuing with resolved defaults.
 */
export function validateOptions(options: BlueprintOptions | undefined): string[] {
  const issues: string[] = [];
  if (!options) return issues;

  const positive = (name: string, value: unknown): void => {
    if (value === undefined) return;
    if (!isFiniteNumber(value) || value <= 0) {
      issues.push(`options.${name} must be a positive finite number.`);
    }
  };

  const nonNegative = (name: string, value: unknown): void => {
    if (value === undefined) return;
    if (!isFiniteNumber(value) || value < 0) {
      issues.push(`options.${name} must be a non-negative finite number.`);
    }
  };

  positive("dotSpacing", options.dotSpacing);
  positive("borderSpacing", options.borderSpacing);
  nonNegative("dotRadius", options.dotRadius);
  nonNegative("cornerRadius", options.cornerRadius);

  if (options.opacity !== undefined) {
    if (!isFiniteNumber(options.opacity) || options.opacity < 0 || options.opacity > 1) {
      issues.push("options.opacity must be between 0 and 1.");
    }
  }

  positive("maxDots", options.maxDots);
  positive("maxPrimitives", options.maxPrimitives);

  if (options.maxDots !== undefined && !Number.isInteger(options.maxDots)) {
    issues.push("options.maxDots should be an integer.");
  }
  if (options.maxPrimitives !== undefined && !Number.isInteger(options.maxPrimitives)) {
    issues.push("options.maxPrimitives should be an integer.");
  }

  for (const name of ["color", "mutedColor", "accentColor"] as const) {
    const value = options[name];
    if (value !== undefined && (typeof value !== "string" || value.trim().length === 0)) {
      issues.push(`options.${name} must be a non-empty string.`);
    }
  }

  const animation = options.animation;
  if (!animation) return issues;

  nonNegative("animation.durationMs", animation.durationMs);
  nonNegative("animation.staggerMs", animation.staggerMs);
  nonNegative("animation.phaseDelayMs", animation.phaseDelayMs);

  if (
    animation.sequence !== undefined &&
    !VALID_SEQUENCES.includes(animation.sequence)
  ) {
    issues.push(
      `options.animation.sequence must be one of: ${VALID_SEQUENCES.join(", ")}.`,
    );
  }

  if (
    animation.seed !== undefined &&
    typeof animation.seed !== "string" &&
    !isFiniteNumber(animation.seed)
  ) {
    issues.push("options.animation.seed must be a string or a finite number.");
  }

  const reveal = animation.reveal;
  if (reveal) {
    nonNegative("animation.reveal.durationMs", reveal.durationMs);
    if (
      reveal.mode !== undefined &&
      reveal.mode !== "fade" &&
      reveal.mode !== "blueprint-to-content"
    ) {
      issues.push(
        'options.animation.reveal.mode must be "fade" or "blueprint-to-content".',
      );
    }
  }

  return issues;
}

export function assertDOMRectLike(value: unknown, name: string): asserts value is DOMRectReadOnly {
  if (
    !value ||
    typeof value !== "object" ||
    !("left" in value) ||
    !("top" in value) ||
    !("width" in value) ||
    !("height" in value)
  ) {
    throw new TypeError(`${name} must be a DOMRect-like object.`);
  }
}
