import { describe, expect, test } from "bun:test";
import type { FishingLineSnapshot } from "@lorahworld/common/Fishing";
import { applyFishingLineUpdate, type TFishingLineViews } from "./fishing-line-views";

const UID = "44444444-4444-4444-8444-444444444444";
const LINE: FishingLineSnapshot = {
  cast_from: [0, 3, 0],
  float_position: [6, 0, 1],
  cast_tick: 100,
  lands_tick: 120,
  biting: false,
};

describe("fishing line views", () => {
  test("a cast flies out from when it was heard, for its ticks of flight", () => {
    const views = applyFishingLineUpdate({}, { uid: UID, line: LINE, reason: "cast" }, 5000, 40);
    expect(views[UID]).toEqual({ line: LINE, cast_at_ms: 5000, flight_seconds: 0.5, bite_at_ms: null });
  });

  test("a bite keeps the cast's time and starts the bite; a fish getting away ends it", () => {
    let views: TFishingLineViews = applyFishingLineUpdate({}, { uid: UID, line: LINE, reason: "cast" }, 5000, 40);
    views = applyFishingLineUpdate(views, { uid: UID, line: { ...LINE, biting: true }, reason: "bite" }, 9000, 40);
    expect(views[UID]!.cast_at_ms).toBe(5000);
    expect(views[UID]!.bite_at_ms).toBe(9000);
    // Repeated news of the same bite keeps its start
    views = applyFishingLineUpdate(views, { uid: UID, line: { ...LINE, biting: true }, reason: "bite" }, 9100, 40);
    expect(views[UID]!.bite_at_ms).toBe(9000);
    views = applyFishingLineUpdate(views, { uid: UID, line: LINE, reason: "escaped" }, 10_000, 40);
    expect(views[UID]!.bite_at_ms).toBeNull();
  });

  test("a line out when we arrive has landed; a line reeled in is gone", () => {
    let views = applyFishingLineUpdate({}, { uid: UID, line: LINE, reason: "snapshot" }, 5000, 40);
    expect(views[UID]!.cast_at_ms).toBe(4500);
    views = applyFishingLineUpdate(views, { uid: UID, line: null, reason: "caught" }, 6000, 40);
    expect(views).toEqual({});
    expect(applyFishingLineUpdate(views, { uid: UID, line: null, reason: "reeled" }, 6000, 40)).toBe(views);
  });
});
