import { describe, expect, test } from "bun:test";
import {
  QUADRUPED_GAITS,
  QUADRUPED_LEG_CORNERS,
  quadrupedLegPhaseOffset,
  type QuadrupedGait,
} from "./quadruped-gait";

const corner = (front: boolean, left: boolean) => ({ front, left });
const FRONT_LEFT = corner(true, true);
const FRONT_RIGHT = corner(true, false);
const HIND_LEFT = corner(false, true);
const HIND_RIGHT = corner(false, false);

/** Whether two legs swing together in a gait. */
const together = (gait: QuadrupedGait, a: typeof FRONT_LEFT, b: typeof FRONT_LEFT): boolean =>
  quadrupedLegPhaseOffset(gait, a) === quadrupedLegPhaseOffset(gait, b);

describe("quadruped gaits", () => {
  test("a trot moves the diagonal pairs together", () => {
    expect(together("trot", FRONT_LEFT, HIND_RIGHT)).toBeTrue();
    expect(together("trot", FRONT_RIGHT, HIND_LEFT)).toBeTrue();
    expect(together("trot", FRONT_LEFT, FRONT_RIGHT)).toBeFalse();
    expect(together("trot", FRONT_LEFT, HIND_LEFT)).toBeFalse();
  });

  test("a pace moves each side's legs together", () => {
    expect(together("pace", FRONT_LEFT, HIND_LEFT)).toBeTrue();
    expect(together("pace", FRONT_RIGHT, HIND_RIGHT)).toBeTrue();
    expect(together("pace", FRONT_LEFT, FRONT_RIGHT)).toBeFalse();
  });

  test("a bound moves the front pair, then the hind pair", () => {
    expect(together("bound", FRONT_LEFT, FRONT_RIGHT)).toBeTrue();
    expect(together("bound", HIND_LEFT, HIND_RIGHT)).toBeTrue();
    expect(together("bound", FRONT_LEFT, HIND_LEFT)).toBeFalse();
  });

  test("every gait splits the four legs two and two, half a cycle apart", () => {
    for (const gait of QUADRUPED_GAITS) {
      const offsets = QUADRUPED_LEG_CORNERS.map((leg) => quadrupedLegPhaseOffset(gait, leg));
      expect(offsets.filter((offset) => offset === 0)).toHaveLength(2);
      expect(offsets.filter((offset) => offset === Math.PI)).toHaveLength(2);
    }
    // The corners' sides agree with their left flags (models face +z: left is -x)
    for (const leg of QUADRUPED_LEG_CORNERS) {
      expect(leg.side).toBe(leg.left ? -1 : 1);
    }
  });
});
