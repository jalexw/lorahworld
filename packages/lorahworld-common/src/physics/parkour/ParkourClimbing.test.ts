// ParkourClimbing.test.ts
//
// The parkour suite's vertical half, on the parkour test world's course:
// what a jump reaches (a one-block ledge, a staircase, a gap between
// pillars) and what it does not (a two-block wall, climbing out of a pit) —
// with the body never passing into a block on the way.

import { describe, expect, test } from "bun:test";
import { parkourCourseLayout } from "@/TestWorlds";
import {
  createParkourRunner,
  parkourInput,
} from "@/tests/parkour-runner";
import { CONTACT_SKIN, PLAYER_COLLISION_RADIUS } from "@/physics/collision";

const course = parkourCourseLayout();
const r = PLAYER_COLLISION_RADIUS;
const walkEast = parkourInput();
const jumpEast = parkourInput({ jump: true });

describe("parkour: a one-block ledge", () => {
  const { ledge } = course;

  test("walking into it stops the body flush against its face", () => {
    const runner = createParkourRunner(ledge.start);
    runner.hold(walkEast, 120);
    const [x, y] = runner.position();
    expect(x + r).toBeCloseTo(ledge.face_x - CONTACT_SKIN, 6);
    expect(y).toBe(0);
    expect(runner.velocity()[0]).toBe(0);
    expect(runner.violations).toEqual([]);
  });

  test("a running jump climbs onto it", () => {
    const runner = createParkourRunner(ledge.start);
    const steps = runner.hold(
      jumpEast,
      240,
      (at) => at.position()[0] > ledge.face_x + 1.5,
    );
    expect(steps).toBeLessThan(240);
    runner.hold(walkEast, 10);
    expect(runner.position()[1]).toBe(ledge.top_y);
    expect(runner.violations).toEqual([]);
  });

  test("a standing jump from flush against its face climbs it too", () => {
    const runner = createParkourRunner(ledge.start);
    runner.hold(walkEast, 120);
    runner.hold(jumpEast, 120, (at) => at.position()[0] > ledge.face_x + 1);
    runner.hold(walkEast, 10);
    expect(runner.position()[1]).toBe(ledge.top_y);
    expect(runner.violations).toEqual([]);
  });

  test("walking off its far side drops back to the ground", () => {
    const runner = createParkourRunner([ledge.face_x + 1.5, ledge.top_y, ledge.lane_z]);
    runner.hold(walkEast, 240, (at) => at.position()[0] > ledge.far_x + 2);
    // Still standing on it while any of the body is over the edge...
    expect(runner.maxFeetY).toBe(ledge.top_y);
    // ...then down to the grass
    runner.hold(walkEast, 60);
    expect(runner.position()[1]).toBe(0);
    expect(runner.violations).toEqual([]);
  });
});

describe("parkour: a two-block wall", () => {
  const { wall } = course;

  test("no amount of jumping at it gets the body over or into it", () => {
    const runner = createParkourRunner(wall.start);
    runner.hold(jumpEast, 600);
    const [x, y] = runner.position();
    expect(x + r).toBeLessThanOrEqual(wall.face_x);
    expect(x + r).toBeCloseTo(wall.face_x - CONTACT_SKIN, 6);
    // Jumping the whole time, yet never higher than a jump from the ground
    expect(runner.maxFeetY).toBeLessThan(1.5);
    expect(y).toBeLessThan(1.5);
    expect(runner.violations).toEqual([]);
  });

  test("sprint-jumping at it is stopped just the same", () => {
    const runner = createParkourRunner(wall.start);
    runner.hold(parkourInput({ jump: true, sprint: true }), 600);
    expect(runner.position()[0] + r).toBeLessThanOrEqual(wall.face_x);
    expect(runner.violations).toEqual([]);
  });
});

describe("parkour: a staircase of one-block risers", () => {
  const { stairs } = course;

  test("walking alone cannot climb the first riser", () => {
    const runner = createParkourRunner(stairs.start);
    runner.hold(walkEast, 240);
    expect(runner.position()[1]).toBe(0);
    expect(runner.violations).toEqual([]);
  });

  test("a jump per step climbs to the landing three blocks up", () => {
    const runner = createParkourRunner(stairs.start);
    const steps = runner.hold(
      jumpEast,
      600,
      (at) => at.position()[0] > stairs.landing_x + 1.5,
    );
    expect(steps).toBeLessThan(600);
    runner.hold(walkEast, 20);
    expect(runner.position()[1]).toBe(stairs.top_y);
    expect(runner.violations).toEqual([]);
  });
});

describe("parkour: a gap between two three-block pillars", () => {
  const { gap } = course;

  /** Run at the edge and jump off it, then keep running. */
  function jumpTheGap(sprint: boolean) {
    const runner = createParkourRunner(gap.start);
    const run = parkourInput({ sprint });
    // Take off while the body's trailing edge is still over the pillar
    runner.hold(run, 240, (at) => at.position()[0] > gap.takeoff_x - r / 2);
    runner.step(parkourInput({ sprint, jump: true }));
    runner.hold(run, 240, (at) => at.position()[1] <= gap.top_y && at.velocity()[1] === 0);
    return runner;
  }

  test.each([
    ["a running jump", false],
    ["a sprinting jump", true],
  ])("%s lands on the far pillar", (_name, sprint) => {
    const runner = jumpTheGap(sprint);
    const [x, y] = runner.position();
    expect(y).toBe(gap.top_y);
    expect(x + r).toBeGreaterThan(gap.landing_min_x);
    expect(x - r).toBeLessThan(gap.landing_max_x);
    expect(runner.violations).toEqual([]);
  });

  test("walking off the edge drops into the pit, and the pillars are too tall to jump back out", () => {
    const runner = createParkourRunner(gap.start);
    runner.hold(walkEast, 240, (at) => at.position()[1] === 0);
    expect(runner.position()[1]).toBe(0);
    // Keep jumping east: the far pillar's three-block face holds
    runner.hold(jumpEast, 600);
    expect(runner.position()[0] + r).toBeLessThanOrEqual(gap.landing_min_x);
    expect(runner.maxFeetY).toBe(gap.top_y); // only ever up on the first pillar
    expect(runner.violations).toEqual([]);
  });
});
