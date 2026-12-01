export type GenerationBudget = {
  maxDots: number;
  maxPrimitives: number;
  dotsUsed: number;
  primitivesUsed: number;
  simplified: boolean;
  dropped: number;
};

export function createBudget(maxDots: number, maxPrimitives: number): GenerationBudget {
  return {
    maxDots: Math.max(1, Math.floor(maxDots)),
    maxPrimitives: Math.max(1, Math.floor(maxPrimitives)),
    dotsUsed: 0,
    primitivesUsed: 0,
    simplified: false,
    dropped: 0,
  };
}

export function remainingDots(budget: GenerationBudget): number {
  return Math.max(0, budget.maxDots - budget.dotsUsed);
}

export function canAddPrimitive(budget: GenerationBudget): boolean {
  return budget.primitivesUsed < budget.maxPrimitives;
}

export function markSimplified(budget: GenerationBudget): void {
  budget.simplified = true;
}

export function dropCandidate(budget: GenerationBudget): void {
  budget.simplified = true;
  budget.dropped += 1;
}

/**
 * Number of round-cap dashes produced by a path/line using `0 spacing` and a
 * round line cap. The estimate is intentionally conservative for budgeting.
 */
export function estimateDashes(length: number, spacing: number): number {
  if (length <= 0) return 0;
  return Math.max(1, Math.ceil(length / Math.max(0.5, spacing)) + 1);
}

/**
 * If the desired number of dashes does not fit the budget, increase spacing
 * (never reduce it) and return the largest density that fits.
 */
export function fitDashSpacing(
  length: number,
  spacing: number,
  remaining: number,
): { spacing: number; dashes: number; simplified: boolean } | null {
  if (remaining <= 0 || length <= 0) return null;
  const desired = estimateDashes(length, spacing);
  if (desired <= remaining) {
    return { spacing, dashes: desired, simplified: false };
  }
  if (remaining === 1) {
    return { spacing: Math.max(spacing, length * 2), dashes: 1, simplified: true };
  }
  const adjusted = Math.max(spacing, length / (remaining - 1));
  return {
    spacing: adjusted,
    dashes: Math.min(remaining, estimateDashes(length, adjusted)),
    simplified: true,
  };
}

/**
 * Grows a region's spacing until its dot count fits the remaining budget.
 * Returns `null` when no useful grid can be produced.
 */
export function fitRegionSpacing(
  estimate: number,
  spacing: number,
  remaining: number,
): { spacing: number; simplified: boolean } | null {
  if (remaining <= 0 || estimate <= 0) return null;
  if (estimate <= remaining) return { spacing, simplified: false };
  const factor = Math.sqrt(estimate / remaining);
  return { spacing: spacing * Math.max(1, factor), simplified: true };
}
