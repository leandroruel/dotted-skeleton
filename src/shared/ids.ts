/**
 * Deterministic identifier helpers.
 *
 * Nothing in the library may depend on `Math.random()` for stable output.
 * `seededRandom` is only used by explicitly requested pseudo-random sequences.
 */

const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

export function hashString(input: string): number {
  let hash = FNV_OFFSET;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, FNV_PRIME);
  }
  return hash >>> 0;
}

export function sanitizeId(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, "_");
}

export function stableId(...parts: readonly (string | number)[]): string {
  const seed = parts.join("|");
  return `bp_${hashString(seed).toString(36)}`;
}

export type IdFactory = (seed: string | number) => string;

export function createIdFactory(prefix = "bp"): IdFactory {
  let counter = 0;
  return (seed: string | number) => {
    counter += 1;
    return `${sanitizeId(prefix)}_${counter}_${hashString(String(seed)).toString(36)}`;
  };
}

/** Mulberry32: small, deterministic PRNG with a 32-bit seed. */
export function seededRandom(seed: string | number): () => number {
  let state = typeof seed === "number" ? seed >>> 0 : hashString(String(seed));
  if (state === 0) state = 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: readonly T[], seed: string | number): T[] {
  const result = [...items];
  const random = seededRandom(seed);
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    const current = result[index] as T;
    result[index] = result[target] as T;
    result[target] = current;
  }
  return result;
}
