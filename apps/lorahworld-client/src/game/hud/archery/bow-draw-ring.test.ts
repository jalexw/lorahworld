import { describe, expect, test } from "bun:test";
import { BOW_MIN_DRAW_FRACTION } from "@lorahworld/common/Archery";
import { formatArrowCount, getBowDrawRing } from "./bow-draw-ring";

describe("Bow draw ring", () => {
  test("nothing drawn is an empty ring", () => {
    expect(getBowDrawRing(null)).toEqual({ fill: 0, state: "idle" });
  });

  test("a draw too short to loose is weak, then drawing, then full", () => {
    expect(getBowDrawRing(BOW_MIN_DRAW_FRACTION / 2).state).toBe("weak");
    expect(getBowDrawRing(BOW_MIN_DRAW_FRACTION).state).toBe("drawing");
    expect(getBowDrawRing(0.9)).toEqual({ fill: 0.9, state: "drawing" });
    expect(getBowDrawRing(1)).toEqual({ fill: 1, state: "full" });
    expect(getBowDrawRing(2).fill).toBe(1);
  });

  test("the arrow count reads naturally", () => {
    expect(formatArrowCount(0)).toBe("No arrows");
    expect(formatArrowCount(1)).toBe("1 arrow");
    expect(formatArrowCount(23)).toBe("23 arrows");
  });
});
