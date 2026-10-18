import { describe, expect, it } from "bun:test";
import { blockGroundLift, isGroundHuggingBlockShape } from "./block-ground-lift";

describe("blockGroundLift", () => {
  it("raises a ground decoration to the terrain running through its cell", () => {
    const slope = (x: number): number => 2 + x * 0.1;
    expect(blockGroundLift([3, 2, 0], slope)).toBeCloseTo(0.35, 9);
    expect(blockGroundLift([3, 3, 0], slope)).toBe(0); // on top of something: the terrain is below
    expect(blockGroundLift([3, 1, 0], slope)).toBe(0); // buried: never lifted out of its cell
    expect(blockGroundLift([0, 0, 0], () => 0)).toBe(0); // flat ground at a whole block
  });

  it("applies to plants and farm shapes, not to cubes or masonry", () => {
    expect(isGroundHuggingBlockShape("cross")).toBe(true);
    expect(isGroundHuggingBlockShape("tilled_soil")).toBe(true);
    expect(isGroundHuggingBlockShape("cube")).toBe(false);
    expect(isGroundHuggingBlockShape("stairs")).toBe(false);
  });
});
