import { describe, expect, test } from "bun:test";
import {
  aimDirection,
  distancePointToSegment,
  isTargetInMeleeArc,
  smallestAngleDelta,
} from "./combat-math";
import {
  MELEE_ATTACK_ARC_RADIANS,
  MELEE_ATTACK_RANGE,
  MELEE_ATTACK_VERTICAL_REACH,
} from "./combat-constants";

const BASE_ARC_OPTS = {
  attacker_position: [0, 0, 0] as [number, number, number],
  attack_yaw: 0, // facing +z
  target_radius: 0.5,
  range: MELEE_ATTACK_RANGE,
  arc_radians: MELEE_ATTACK_ARC_RADIANS,
  vertical_reach: MELEE_ATTACK_VERTICAL_REACH,
};

describe("smallestAngleDelta", () => {
  test("returns the direct difference for small angles", () => {
    expect(smallestAngleDelta(0.5, 0.25)).toBeCloseTo(0.25);
    expect(smallestAngleDelta(0.25, 0.5)).toBeCloseTo(-0.25);
  });

  test("wraps around the -PI/PI seam", () => {
    const nearPi = Math.PI - 0.1;
    expect(smallestAngleDelta(nearPi, -nearPi)).toBeCloseTo(-0.2);
    expect(smallestAngleDelta(-nearPi, nearPi)).toBeCloseTo(0.2);
  });
});

describe("isTargetInMeleeArc", () => {
  test("hits a target directly in front within range", () => {
    expect(
      isTargetInMeleeArc({
        ...BASE_ARC_OPTS,
        target_position: [0, 0, 2],
      }),
    ).toBeTrue();
  });

  test("misses a target directly behind the attacker", () => {
    expect(
      isTargetInMeleeArc({
        ...BASE_ARC_OPTS,
        target_position: [0, 0, -2],
      }),
    ).toBeFalse();
  });

  test("misses a target beyond range plus its radius", () => {
    expect(
      isTargetInMeleeArc({
        ...BASE_ARC_OPTS,
        target_position: [0, 0, MELEE_ATTACK_RANGE + 0.5 + 0.01],
      }),
    ).toBeFalse();
    expect(
      isTargetInMeleeArc({
        ...BASE_ARC_OPTS,
        target_position: [0, 0, MELEE_ATTACK_RANGE + 0.5 - 0.01],
      }),
    ).toBeTrue();
  });

  test("hits a point-blank target regardless of facing", () => {
    expect(
      isTargetInMeleeArc({
        ...BASE_ARC_OPTS,
        target_position: [0, 0, -0.3],
      }),
    ).toBeTrue();
  });

  test("misses a target too far above or below", () => {
    expect(
      isTargetInMeleeArc({
        ...BASE_ARC_OPTS,
        target_position: [0, MELEE_ATTACK_VERTICAL_REACH + 0.1, 2],
      }),
    ).toBeFalse();
  });

  test("edge of the arc hits, past the edge misses", () => {
    const justInside = MELEE_ATTACK_ARC_RADIANS / 2 - 0.05;
    const justOutside = MELEE_ATTACK_ARC_RADIANS / 2 + 0.05;
    expect(
      isTargetInMeleeArc({
        ...BASE_ARC_OPTS,
        target_position: [Math.sin(justInside) * 2, 0, Math.cos(justInside) * 2],
      }),
    ).toBeTrue();
    expect(
      isTargetInMeleeArc({
        ...BASE_ARC_OPTS,
        target_position: [
          Math.sin(justOutside) * 2,
          0,
          Math.cos(justOutside) * 2,
        ],
      }),
    ).toBeFalse();
  });

  test("respects a non-zero attack yaw", () => {
    // Facing +x now, so a target at +x should be hit and +z missed
    expect(
      isTargetInMeleeArc({
        ...BASE_ARC_OPTS,
        attack_yaw: Math.PI / 2,
        target_position: [2, 0, 0],
      }),
    ).toBeTrue();
    expect(
      isTargetInMeleeArc({
        ...BASE_ARC_OPTS,
        attack_yaw: Math.PI / 2,
        target_position: [-2, 0, 0],
      }),
    ).toBeFalse();
  });
});

describe("distancePointToSegment", () => {
  test("point on the segment has distance 0", () => {
    const { distance, t } = distancePointToSegment(
      [1, 0, 0],
      [0, 0, 0],
      [2, 0, 0],
    );
    expect(distance).toBeCloseTo(0);
    expect(t).toBeCloseTo(0.5);
  });

  test("perpendicular distance to the middle of a segment", () => {
    const { distance, t } = distancePointToSegment(
      [1, 3, 0],
      [0, 0, 0],
      [2, 0, 0],
    );
    expect(distance).toBeCloseTo(3);
    expect(t).toBeCloseTo(0.5);
  });

  test("clamps to the segment endpoints", () => {
    const beyondEnd = distancePointToSegment([5, 0, 0], [0, 0, 0], [2, 0, 0]);
    expect(beyondEnd.distance).toBeCloseTo(3);
    expect(beyondEnd.t).toBe(1);
    const beforeStart = distancePointToSegment(
      [-4, 0, 0],
      [0, 0, 0],
      [2, 0, 0],
    );
    expect(beforeStart.distance).toBeCloseTo(4);
    expect(beforeStart.t).toBe(0);
  });

  test("degenerate zero-length segment measures to the point", () => {
    const { distance, t } = distancePointToSegment(
      [0, 4, 0],
      [0, 0, 0],
      [0, 0, 0],
    );
    expect(distance).toBeCloseTo(4);
    expect(t).toBe(0);
  });
});

describe("aimDirection", () => {
  test("yaw 0, pitch 0 aims along +z", () => {
    const [x, y, z] = aimDirection(0, 0);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(1);
  });

  test("yaw PI/2 aims along +x", () => {
    const [x, y, z] = aimDirection(Math.PI / 2, 0);
    expect(x).toBeCloseTo(1);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(0);
  });

  test("pitch PI/2 aims straight up", () => {
    const [x, y, z] = aimDirection(0, Math.PI / 2);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(1);
    expect(z).toBeCloseTo(0);
  });

  test("always returns a unit vector", () => {
    const [x, y, z] = aimDirection(1.1, -0.6);
    expect(Math.hypot(x, y, z)).toBeCloseTo(1);
  });
});
