import { describe, expect, test } from "bun:test";
import { describeFishingHint } from "./fishing-hint";

const OK = { ok: true as const, float_position: [6, 0, 1] as [number, number, number], depth: 4 };

describe("the fishing hint", () => {
  test("casts at open water, reels a line in, and shouts when a fish bites", () => {
    expect(describeFishingHint({ line: null, aim: OK, swimming: false, touch: false })).toEqual({
      title: "Fishing Rod",
      action: "Right click to cast",
      tone: "prompt",
    });
    expect(describeFishingHint({ line: { biting: false }, aim: OK, swimming: false, touch: true })?.action).toBe(
      "Tap Use to reel in",
    );
    expect(describeFishingHint({ line: { biting: true }, aim: null, swimming: false, touch: false })).toEqual({
      title: "A bite!",
      action: "Right click to reel it in!",
      tone: "bite",
    });
  });

  test("says why a cast cannot be made", () => {
    expect(
      describeFishingHint({ line: null, aim: { ok: false, reason: "too_far" }, swimming: false, touch: false }),
    ).toMatchObject({ action: "Too far to cast", tone: "refusal" });
    expect(describeFishingHint({ line: null, aim: OK, swimming: true, touch: false })?.tone).toBe("refusal");
    expect(describeFishingHint({ line: null, aim: null, swimming: false, touch: false })).toBeNull();
  });
});
