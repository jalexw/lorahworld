import { describe, expect, test } from "bun:test";
import { emoteIndexForKey, emoteWheelSpot } from "./emote-wheel-layout";

describe("emoteWheelSpot", () => {
  test("starts at the top and goes round clockwise", () => {
    const top = emoteWheelSpot(0, 8);
    expect(top.left_percent).toBeCloseTo(50);
    expect(top.top_percent).toBeCloseTo(12);
    const right = emoteWheelSpot(2, 8);
    expect(right.left_percent).toBeCloseTo(88);
    expect(right.top_percent).toBeCloseTo(50);
    const bottom = emoteWheelSpot(4, 8);
    expect(bottom.top_percent).toBeCloseTo(88);
  });
});

describe("emoteIndexForKey", () => {
  test("1 to n pick an emote, anything else none", () => {
    expect(emoteIndexForKey("1", 8)).toBe(0);
    expect(emoteIndexForKey("8", 8)).toBe(7);
    expect(emoteIndexForKey("9", 8)).toBeNull();
    expect(emoteIndexForKey("0", 8)).toBeNull();
    expect(emoteIndexForKey("g", 8)).toBeNull();
  });
});
