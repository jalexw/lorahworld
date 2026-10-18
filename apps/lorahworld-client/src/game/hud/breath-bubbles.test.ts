import { describe, expect, it } from "bun:test";
import { BREATH_BUBBLE_COUNT, getBreathBubbles } from "./breath-bubbles";

describe("getBreathBubbles", () => {
  it("shows no meter while the breath is full", () => {
    expect(getBreathBubbles(undefined)).toBeNull();
    expect(getBreathBubbles(null)).toBeNull();
  });

  it("bursts a bubble for every second of breath used, popping the one in use", () => {
    const bubbles = getBreathBubbles(6.5)!;
    expect(bubbles).toHaveLength(BREATH_BUBBLE_COUNT);
    expect(bubbles.filter((bubble) => bubble === "full")).toHaveLength(6);
    expect(bubbles[6]).toBe("popping");
    expect(bubbles.slice(7).every((bubble) => bubble === "burst")).toBe(true);
    expect(getBreathBubbles(0)!.every((bubble) => bubble === "burst")).toBe(true);
    expect(getBreathBubbles(99)!.every((bubble) => bubble === "full")).toBe(true);
  });
});
