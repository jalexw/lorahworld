import { describe, expect, test } from "bun:test";
import {
  FLOAT_BITE_DIP,
  FLOAT_BITE_JERK,
  FLOAT_BOB_AMPLITUDE,
  fishingFloatPose,
  fishingLineSag,
  writeFishingLinePoints,
  type IFloatTiming,
} from "./float-motion";

const TIMING: IFloatTiming = {
  line: { cast_from: [0, 3, 0], float_position: [10, 0, 0], biting: false },
  cast_at_ms: 1000,
  flight_seconds: 0.8,
  bite_at_ms: null,
};

describe("the float", () => {
  test("flies out from the rod in an arc, landing where the server put it", () => {
    const at: [number, number, number] = [0, 0, 0];
    expect(fishingFloatPose(TIMING, 1000, at)).toBe("flying");
    expect(at).toEqual([0, 3, 0]);
    expect(fishingFloatPose(TIMING, 1400, at)).toBe("flying");
    expect(at[0]).toBeCloseTo(5, 9);
    expect(at[1]).toBeGreaterThan(1.5); // over the straight line's midpoint
    expect(fishingFloatPose(TIMING, 1800, at)).toBe("floating");
    expect(at[0]).toBe(10);
    expect(Math.abs(at[1])).toBeLessThanOrEqual(FLOAT_BOB_AMPLITUDE + 1e-9);
  });

  test("is jerked under while a fish bites", () => {
    const at: [number, number, number] = [0, 0, 0];
    const biting: IFloatTiming = { ...TIMING, line: { ...TIMING.line, biting: true }, bite_at_ms: 5000 };
    for (const now of [5000, 5030, 5100, 5500]) {
      expect(fishingFloatPose(biting, now, at)).toBe("biting");
      expect(at[1]).toBeLessThanOrEqual(-FLOAT_BITE_DIP + FLOAT_BITE_JERK + 1e-9);
      expect(at[1]).toBeGreaterThanOrEqual(-FLOAT_BITE_DIP - FLOAT_BITE_JERK - 1e-9);
    }
  });
});

describe("the line", () => {
  test("runs from the rod's tip to the float, sagging in the middle unless a fish pulls it taut", () => {
    const points = new Float32Array(9 * 3);
    writeFishingLinePoints([0, 3, 0], [8, 0, 0], 0.5, 8, points);
    expect([points[0], points[1], points[2]]).toEqual([0, 3, 0]);
    expect([points[24], points[25], points[26]]).toEqual([8, 0, 0]);
    // The middle point sits `sag` under the straight line's middle
    expect(points[13]).toBeCloseTo(1.5 - 0.5, 5);
    expect(fishingLineSag("biting", 10)).toBeLessThan(fishingLineSag("floating", 10));
    expect(fishingLineSag("floating", 100)).toBe(1);
  });

  test("never hangs under the float: its slack lies along the water", () => {
    // A long, slack line from a rod only a little over the water
    const points = new Float32Array(15 * 3);
    writeFishingLinePoints([0, 1, 0], [12, 0.1, 0], 1, 14, points);
    for (let i = 0; i <= 14; i++) {
      expect(points[i * 3 + 1]).toBeGreaterThanOrEqual(0.1 - 1e-6);
    }
    expect(points[14 * 3 + 1]).toBeCloseTo(0.1, 6);
    // ...the same from a float flying up over the rod
    writeFishingLinePoints([0, 1, 0], [4, 3, 0], 0.5, 14, points);
    for (let i = 0; i <= 14; i++) {
      expect(points[i * 3 + 1]).toBeGreaterThanOrEqual(1 - 1e-6);
    }
  });
});
