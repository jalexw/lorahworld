import { describe, expect, it } from "bun:test";
import { SHELTER_REACH_CELLS, isShelteredInColumn, skySurfaceHeight } from "./shelter-probe";

describe("shelter probe", () => {
  it("is open sky over an empty column", () => {
    expect(isShelteredInColumn(undefined, 5)).toBe(false);
    expect(isShelteredInColumn([], 5)).toBe(false);
  });

  it("is sheltered under a roof within reach", () => {
    expect(isShelteredInColumn([10], 5.6)).toBe(true);
    expect(isShelteredInColumn([0, 1, 9], 5.6)).toBe(true);
  });

  it("is not sheltered by the floor it stands over", () => {
    expect(isShelteredInColumn([4], 5.6)).toBe(false);
    // A cell whose top is just at the camera does not cover it
    expect(isShelteredInColumn([5], 5.98)).toBe(false);
  });

  it("is sheltered inside a solid cell (a camera pushed into a wall)", () => {
    expect(isShelteredInColumn([5], 5.5)).toBe(true);
  });

  it("ignores a roof out of reach, but not a nearer one under it", () => {
    expect(isShelteredInColumn([5 + SHELTER_REACH_CELLS + 1], 5)).toBe(false);
    expect(isShelteredInColumn([12, 5 + SHELTER_REACH_CELLS + 1], 5)).toBe(true);
  });

  it("lands the rain on the highest solid block, or the ground", () => {
    expect(skySurfaceHeight(undefined, 3.2)).toBe(3.2);
    expect(skySurfaceHeight([3, 7], 3.2)).toBe(8);
    // A block buried under the ground leaves the ground on top
    expect(skySurfaceHeight([1], 3.2)).toBe(3.2);
  });
});
