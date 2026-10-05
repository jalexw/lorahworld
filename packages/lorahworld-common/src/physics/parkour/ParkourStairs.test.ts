// ParkourStairs.test.ts
//
// The parkour suite's flight of stone stairs: half-block treads and steps
// a player walks up and down — never jumps — with the body never passing
// into a stair or its supports on the way.

import { describe, expect, test } from "bun:test";
import { parkourCourseLayout } from "@/TestWorlds";
import {
  createParkourRunner,
  headingTowards,
  parkourInput,
  type IParkourRunner,
} from "@/tests/parkour-runner";
import { CONTACT_SKIN, PLAYER_COLLISION_RADIUS } from "@/physics/collision";

const { stone_stairs: stairs } = parkourCourseLayout();
const r = PLAYER_COLLISION_RADIUS;
const walkEast = parkourInput();
const walkWest = parkourInput({ cameraYaw: headingTowards(-1, 0) });

/** Hold `input`, recording the height of the feet after every step. */
function heightsWhile(
  runner: IParkourRunner,
  input: ReturnType<typeof parkourInput>,
  max_steps: number,
  until: (at: IParkourRunner) => boolean,
): { steps: number; heights: number[] } {
  const heights: number[] = [];
  let steps = 0;
  while (steps < max_steps && !until(runner)) {
    runner.step(input);
    heights.push(runner.position()[1]);
    steps++;
  }
  return { steps, heights };
}

/** Whether every height is a whole number of half blocks: planted on a tread or step. */
const planted = (heights: readonly number[]): boolean =>
  heights.every((y) => Number.isInteger(y * 2));

describe("parkour: a flight of stone stairs", () => {
  test("walking takes a player up to the landing — half a block at a time, feet on a tread the whole way", () => {
    const runner = createParkourRunner(stairs.start);
    const { steps, heights } = heightsWhile(
      runner,
      walkEast,
      600,
      (at) => at.position()[0] > stairs.landing_x + 1.5,
    );
    expect(steps).toBeLessThan(600);
    expect(runner.position()[1]).toBe(stairs.top_y);
    // Never off the ground: every step ends standing on something
    expect(planted(heights)).toBeTrue();
    // Up by halves, never skipping one
    expect([...new Set(heights)]).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3]);
    expect(runner.violations).toEqual([]);
  });

  test("it takes hardly longer than walking the same distance on the flat", () => {
    const climb = createParkourRunner(stairs.start);
    const distance: number = stairs.landing_x + 1.5 - stairs.start[0];
    const climbing = climb.hold(walkEast, 600, (at) => at.position()[0] > stairs.landing_x + 1.5);
    const flat = createParkourRunner([stairs.start[0], 0, stairs.lane_z - 6]);
    const walking = flat.hold(walkEast, 600, (at) => at.position()[0] > stairs.start[0] + distance);
    expect(climbing).toBeLessThanOrEqual(walking + 2);
  });

  test("sprinting up works the same", () => {
    const runner = createParkourRunner(stairs.start);
    const { heights } = heightsWhile(
      runner,
      parkourInput({ sprint: true }),
      600,
      (at) => at.position()[0] > stairs.landing_x + 1.5,
    );
    expect(runner.position()[1]).toBe(stairs.top_y);
    expect(planted(heights)).toBeTrue();
    expect(runner.violations).toEqual([]);
  });

  test("walking back down steps down each half block, planted the whole way", () => {
    const runner = createParkourRunner([stairs.landing_x + 1.5, stairs.top_y, stairs.lane_z]);
    const { heights } = heightsWhile(
      runner,
      walkWest,
      600,
      (at) => at.position()[0] < stairs.face_x - 2,
    );
    expect(runner.position()[1]).toBe(0);
    expect(planted(heights)).toBeTrue();
    expect([...new Set(heights)]).toEqual([3, 2.5, 2, 1.5, 1, 0.5, 0]);
    expect(runner.violations).toEqual([]);
  });

  test("jumping up it lands on the stairs, never inside them", () => {
    const runner = createParkourRunner(stairs.start);
    runner.hold(parkourInput({ jump: true }), 600, (at) => at.position()[0] > stairs.landing_x + 0.5);
    // Let go, and let the hop in progress land
    runner.hold(parkourInput({ moveForward: false }), 120);
    expect(runner.position()[1]).toBe(stairs.top_y);
    expect(runner.violations).toEqual([]);
  });

  test("from the side, a stair's step is a whole block: walking into it stops at its face", () => {
    // Coming north at the first stair's middle, where the step stands
    // beside the tread
    const south_face: number = stairs.lane_z_cell + 2;
    const runner = createParkourRunner([stairs.face_x + 0.5, 0, south_face + 2]);
    runner.hold(parkourInput({ cameraYaw: headingTowards(0, -1) }), 240);
    const [, y, z] = runner.position();
    expect(z - r).toBeCloseTo(south_face + CONTACT_SKIN, 6);
    expect(y).toBe(0);
    expect(runner.violations).toEqual([]);
  });
});
