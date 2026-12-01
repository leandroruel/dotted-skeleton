import { describe, expect, it } from "vitest";
import {
  createIdFactory,
  hashString,
  sanitizeId,
  seededRandom,
  seededShuffle,
  stableId,
} from "../../src/shared/ids.js";

describe("ids", () => {
  it("hashes deterministically", () => {
    expect(hashString("abc")).toBe(hashString("abc"));
    expect(hashString("abc")).not.toBe(hashString("abd"));
  });

  it("creates stable ids from parts", () => {
    expect(stableId("node", 1, "text")).toBe(stableId("node", 1, "text"));
    expect(stableId("node", 1, "text")).not.toBe(stableId("node", 2, "text"));
    expect(stableId("node", 1, "text")).toMatch(/^bp_[a-z0-9]+$/);
  });

  it("creates unique deterministic factory ids", () => {
    const factoryA = createIdFactory("overlay");
    const factoryB = createIdFactory("overlay");
    expect(factoryA("x")).toBe(factoryB("x"));
    expect(factoryA("x")).not.toBe(factoryA("y"));
  });

  it("sanitizes unsafe characters", () => {
    expect(sanitizeId("a b/c:d")).toBe("a_b_c_d");
  });

  it("shuffles deterministically with a seed", () => {
    const input = [1, 2, 3, 4, 5, 6];
    const first = seededShuffle(input, "seed");
    const second = seededShuffle(input, "seed");
    expect(first).toEqual(second);
    expect([...first].sort((a, b) => a - b)).toEqual(input);
    expect(seededShuffle(input, "other")).not.toEqual(first);
  });

  it("produces values in [0, 1)", () => {
    const random = seededRandom(7);
    for (let index = 0; index < 100; index += 1) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
