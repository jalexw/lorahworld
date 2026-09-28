import { describe, expect, test } from "bun:test";
import { getPreviewBowDraw } from "./preview-bow-draw";

describe("Previewed bow draw", () => {
  test("the draw clip nocks, raises and pulls the string over its second", () => {
    expect(getPreviewBowDraw("bow_drawing", 0)).toEqual({ pull: 0, nocked: true, aim: 0 });
    expect(getPreviewBowDraw("bow_drawing", 0.2).aim).toBe(1);
    expect(getPreviewBowDraw("bow_drawing", 0.6).pull).toBeCloseTo(0.5);
    expect(getPreviewBowDraw("bow_drawing", 3)).toEqual({ pull: 1, nocked: true, aim: 1 });
  });

  test("the release holds the aim, then lowers", () => {
    expect(getPreviewBowDraw("bow_release", 0.1)).toEqual({ pull: 0, nocked: false, aim: 1 });
    expect(getPreviewBowDraw("bow_release", 5).aim).toBe(0);
  });

  test("any other clip leaves the bow at rest", () => {
    expect(getPreviewBowDraw("idle", 1)).toEqual({ pull: 0, nocked: false, aim: 0 });
    expect(getPreviewBowDraw(null, 1)).toEqual({ pull: 0, nocked: false, aim: 0 });
  });
});
