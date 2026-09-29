// ParkourPassages.test.ts
//
// The parkour suite's horizontal half, on the parkour test world's course:
// fitting through what the body fits — a one-block hallway, a roofed
// tunnel, under a beam — without ever passing into its walls, and being
// stopped by what it does not fit (a too-low roof, a diagonal crack
// between two pillars).

import { describe, expect, test } from "bun:test";
import { parkourCourseLayout } from "@/TestWorlds";
import { CHARACTER_HEIGHT_SCALE } from "@/player/character-height";
import {
  createParkourRunner,
  headingTowards,
  parkourInput,
  type IParkourRunner,
} from "@/tests/parkour-runner";
import {
  CONTACT_SKIN,
  CORNER_SLIDE_DISTANCE,
  PLAYER_COLLISION_RADIUS,
} from "@/physics/collision";

const course = parkourCourseLayout();
const r = PLAYER_COLLISION_RADIUS;
const walkEast = parkourInput();
/** The tallest character there is: too tall for a three-block roof. */
const TALLEST = { height: CHARACTER_HEIGHT_SCALE.max };

describe("parkour: a one-block-wide hallway", () => {
  const { hallway } = course;
  const inner_min_z = hallway.lane_z_cell;
  const inner_max_z = hallway.lane_z_cell + 1;
  const pastTheEnd = (at: IParkourRunner) =>
    at.position()[0] > hallway.max_x + 1;

  test("the body walks its whole length without touching either wall", () => {
    const runner = createParkourRunner(hallway.start);
    const steps = runner.hold(walkEast, 600, pastTheEnd);
    expect(steps).toBeLessThan(600);
    expect(runner.position()[2]).toBeCloseTo(hallway.lane_z, 9);
    expect(runner.violations).toEqual([]);
  });

  test("every character fits, the tallest included", () => {
    const runner = createParkourRunner(hallway.start, { appearance: TALLEST });
    expect(runner.hold(walkEast, 600, pastTheEnd)).toBeLessThan(600);
    expect(runner.violations).toEqual([]);
  });

  test("sprint-jumping down it never clips a wall", () => {
    const runner = createParkourRunner(hallway.start);
    const run = parkourInput({ sprint: true, jump: true });
    expect(runner.hold(run, 600, pastTheEnd)).toBeLessThan(600);
    expect(runner.violations).toEqual([]);
  });

  test("an approach a little off the centre line is eased in past the door frame", () => {
    const offset = CORNER_SLIDE_DISTANCE / 2 + (0.5 - r);
    for (const side of [-1, 1]) {
      const runner = createParkourRunner([
        hallway.start[0],
        0,
        hallway.lane_z + side * offset,
      ]);
      expect(runner.hold(walkEast, 600, pastTheEnd)).toBeLessThan(600);
      const z = runner.position()[2];
      expect(z - r).toBeGreaterThanOrEqual(inner_min_z);
      expect(z + r).toBeLessThanOrEqual(inner_max_z);
      expect(runner.violations).toEqual([]);
    }
  });

  test("an approach far off the centre line stops flat against the door frame", () => {
    const runner = createParkourRunner([
      hallway.start[0],
      0,
      hallway.lane_z + 0.5 - r + CORNER_SLIDE_DISTANCE + 0.05,
    ]);
    runner.hold(walkEast, 240);
    expect(runner.position()[0] + r).toBeCloseTo(hallway.min_x - CONTACT_SKIN, 6);
    expect(runner.violations).toEqual([]);
  });

  test("steering into a wall inside slides along it, pressed flush", () => {
    const runner = createParkourRunner([hallway.min_x + 1, 0, hallway.lane_z]);
    // Forward-right: east and south into the south wall
    const diagonal = parkourInput({ cameraYaw: headingTowards(1, 1) });
    runner.hold(diagonal, 60);
    const [x, , z] = runner.position();
    expect(z + r).toBeCloseTo(inner_max_z - CONTACT_SKIN, 6);
    expect(x).toBeGreaterThan(hallway.min_x + 2); // still making way east
    expect(runner.violations).toEqual([]);
  });

  test("strafing hard into a wall at a sprint never pushes the body into it", () => {
    const runner = createParkourRunner([hallway.min_x + 1, 0, hallway.lane_z]);
    const strafe = parkourInput({ moveForward: false, moveLeft: true, jump: true });
    runner.hold(strafe, 240);
    expect(runner.position()[2] - r).toBeCloseTo(inner_min_z + CONTACT_SKIN, 6);
    expect(runner.violations).toEqual([]);
  });
});

describe("parkour: a roofed tunnel three blocks high", () => {
  const { tunnel } = course;
  const pastTheEnd = (at: IParkourRunner) =>
    at.position()[0] > tunnel.max_x + 1;

  test("the default character walks through it", () => {
    const runner = createParkourRunner(tunnel.start);
    expect(runner.body.height).toBeLessThan(tunnel.ceiling_y);
    expect(runner.hold(walkEast, 600, pastTheEnd)).toBeLessThan(600);
    expect(runner.maxFeetY).toBe(0);
    expect(runner.violations).toEqual([]);
  });

  test("jumping inside bumps the head on the roof", () => {
    const runner = createParkourRunner([tunnel.min_x + 2, 0, tunnel.lane_z]);
    runner.hold(parkourInput({ moveForward: false, jump: true }), 120);
    expect(runner.maxFeetY + runner.body.height).toBeLessThanOrEqual(
      tunnel.ceiling_y + 1e-9,
    );
    expect(runner.maxFeetY).toBeGreaterThan(0); // it did leave the ground
    expect(runner.violations).toEqual([]);
  });

  test("a character too tall for it is stopped at its mouth", () => {
    const runner = createParkourRunner(tunnel.start, { appearance: TALLEST });
    expect(runner.body.height).toBeGreaterThan(tunnel.ceiling_y);
    runner.hold(walkEast, 240);
    expect(runner.position()[0] + r).toBeCloseTo(tunnel.min_x - CONTACT_SKIN, 6);
    expect(runner.violations).toEqual([]);
  });
});

describe("parkour: two pillars touching at a corner", () => {
  const { corner } = course;

  test("the body cannot squeeze diagonally between them", () => {
    const runner = createParkourRunner(corner.start);
    // Straight at the crack: west (towards pillar A) and south (towards B)
    const atTheCrack = parkourInput({ cameraYaw: headingTowards(-1, 1), jump: true });
    runner.hold(atTheCrack, 240);
    const [x, , z] = runner.position();
    // Wedged into the corner of its own cell...
    expect(x - r).toBeCloseTo(corner.pillar_b[0] + CONTACT_SKIN, 6);
    expect(z + r).toBeCloseTo(corner.pillar_b[2] - CONTACT_SKIN, 6);
    // ...never through to the far side
    expect(runner.violations).toEqual([]);
  });
});

describe("parkour: a beam overhead three blocks up", () => {
  const { beam } = course;
  const pastIt = (at: IParkourRunner) =>
    at.position()[0] > beam.beam_x + 3;

  test("the default character walks under it instead of being walled off", () => {
    const runner = createParkourRunner(beam.start);
    expect(runner.hold(walkEast, 600, pastIt)).toBeLessThan(600);
    expect(runner.maxFeetY).toBe(0);
    expect(runner.violations).toEqual([]);
  });

  test("a jump under it bumps the head instead of climbing on top", () => {
    const runner = createParkourRunner([beam.beam_x + 0.5, 0, beam.lane_z]);
    runner.hold(parkourInput({ moveForward: false, jump: true }), 120);
    expect(runner.maxFeetY + runner.body.height).toBeLessThanOrEqual(
      beam.beam_bottom_y + 1e-9,
    );
    expect(runner.violations).toEqual([]);
  });

  test("the tallest character is stopped by it", () => {
    const runner = createParkourRunner(beam.start, { appearance: TALLEST });
    runner.hold(walkEast, 240);
    expect(runner.position()[0] + r).toBeCloseTo(beam.beam_x - CONTACT_SKIN, 6);
    expect(runner.violations).toEqual([]);
  });
});
