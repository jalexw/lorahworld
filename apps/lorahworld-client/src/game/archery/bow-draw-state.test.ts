import { describe, expect, test } from "bun:test";
import {
  BOW_AIM_LOWER_MS,
  BOW_DRAW_RAISE_FRACTION,
  BOW_RELEASE_HOLD_MS,
  getBowAimWeight,
  getBowStringPullFraction,
  getLocalBowDrawFraction,
  type ILocalBowDraw,
} from "./bow-draw-state";

const draw: ILocalBowDraw = {
  bow_id: "hunting_bow",
  inventory_slot: 0,
  started_at_ms: 1000,
  draw_seconds: 1,
};

describe("Local bow draw", () => {
  test("the draw fraction runs on the archer's own draw time", () => {
    expect(getLocalBowDrawFraction(draw, 1000)).toBe(0);
    expect(getLocalBowDrawFraction(draw, 1500)).toBe(0.5);
    expect(getLocalBowDrawFraction(draw, 5000)).toBe(1);
  });

  test("the string stays put while the bow comes up, then comes back to full", () => {
    expect(getBowStringPullFraction(0)).toBe(0);
    expect(getBowStringPullFraction(BOW_DRAW_RAISE_FRACTION)).toBe(0);
    expect(getBowStringPullFraction(0.6)).toBeCloseTo(0.5);
    expect(getBowStringPullFraction(1)).toBe(1);
  });

  test("the aim rises over the raise and holds while drawn", () => {
    const state = { draw, lowered_at_ms: null, loosed: false };
    expect(getBowAimWeight(state, 1000)).toBe(0);
    expect(getBowAimWeight(state, 1000 + 100)).toBeCloseTo(0.5);
    expect(getBowAimWeight(state, 4000)).toBe(1);
  });

  test("a shot holds the aim through the follow-through, then lowers", () => {
    const state = { draw: null, lowered_at_ms: 2000, loosed: true };
    expect(getBowAimWeight(state, 2000 + BOW_RELEASE_HOLD_MS)).toBe(1);
    expect(getBowAimWeight(state, 2000 + BOW_RELEASE_HOLD_MS + BOW_AIM_LOWER_MS / 2)).toBeCloseTo(0.5);
    expect(getBowAimWeight(state, 2000 + BOW_RELEASE_HOLD_MS + BOW_AIM_LOWER_MS)).toBe(0);
  });

  test("a lowered bow drops straight away, and nothing drawn is no aim", () => {
    expect(
      getBowAimWeight({ draw: null, lowered_at_ms: 2000, loosed: false }, 2000 + BOW_AIM_LOWER_MS),
    ).toBe(0);
    expect(getBowAimWeight({ draw: null, lowered_at_ms: null, loosed: false }, 0)).toBe(0);
  });
});
