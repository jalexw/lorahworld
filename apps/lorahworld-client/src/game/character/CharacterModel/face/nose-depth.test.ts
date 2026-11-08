import { describe, expect, test } from "bun:test";
import { NOSE_SIZE_RANGE } from "@lorahworld/common/player";
import { EVIL_WIZARD_APPEARANCE, GOBLIN_APPEARANCE } from "@lorahworld/common/Combat";
import { NOSE_SIZE_SLIDER } from "@/lib/character-appearance-options";
import { NOSE_FULL_DEPTH_SIZE, NOSE_SOFT_DEPTH, noseDepthScale } from "./nose-field";

describe("nose depth", () => {
  test("a player's nose is pressed back into the face", () => {
    for (let size = NOSE_SIZE_SLIDER.min; size <= NOSE_SIZE_SLIDER.max + 1e-9; size += 0.1) {
      expect(noseDepthScale(size)).toBeLessThan(0.75);
    }
    expect(noseDepthScale(NOSE_SIZE_RANGE.min)).toBeCloseTo(NOSE_SOFT_DEPTH, 5);
  });

  test("a villain's big nose keeps (nearly) its full depth", () => {
    expect(noseDepthScale(GOBLIN_APPEARANCE.noseSize)).toBeCloseTo(1, 5);
    expect(noseDepthScale(EVIL_WIZARD_APPEARANCE.noseSize)).toBeGreaterThan(0.9);
    expect(noseDepthScale(NOSE_FULL_DEPTH_SIZE)).toBeCloseTo(1, 5);
  });

  test("never shrinks as the nose grows", () => {
    let previous: number = 0;
    for (let size = NOSE_SIZE_RANGE.min; size <= NOSE_SIZE_RANGE.max + 1e-9; size += 0.02) {
      const depth: number = noseDepthScale(size);
      expect(depth).toBeGreaterThanOrEqual(previous - 1e-12);
      previous = depth;
    }
  });
});
