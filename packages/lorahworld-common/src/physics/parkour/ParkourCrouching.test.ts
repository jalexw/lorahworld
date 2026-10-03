// ParkourCrouching.test.ts
//
// The parkour suite's crouching: characters a little too tall for the
// course's three-block tunnel and beam crouch-walk under them — and a
// ceiling too low to stand under holds the crouch, whatever the crouch key
// does, until the body has walked back out into the open.

import { describe, expect, test } from "bun:test";
import { parkourCourseLayout } from "@/TestWorlds";
import {
  createParkourRunner,
  parkourInput,
  type IParkourRunner,
} from "@/tests/parkour-runner";
import {
  CONTACT_SKIN,
  PLAYER_COLLISION_RADIUS,
} from "@/physics/collision";
import {
  CROUCH_MOVEMENT_SPEED_MULTIPLIER,
  WALK_SPEED,
} from "@/physics/PlayerMovementTuning";

const course = parkourCourseLayout();
const r = PLAYER_COLLISION_RADIUS;
const CROUCH_SPEED = WALK_SPEED * CROUCH_MOVEMENT_SPEED_MULTIPLIER;

const walkEast = parkourInput();
const crouchEast = parkourInput({ crouch: true });
const standStill = parkourInput({ moveForward: false });

/**
 * Characters taller than the three-block roofs standing, but not crouched:
 * a classic rig a tenth taller than its default, and a petite one a little
 * taller than that.
 */
const TOO_TALL_TO_STAND = [
  ["a tall classic character", { height: 1.1 }],
  ["a tall petite character", { rigStyle: "petite", height: 1.12 }],
] as const;

const horizontalSpeed = (runner: IParkourRunner): number =>
  Math.hypot(runner.velocity()[0], runner.velocity()[2]);

describe.each(TOO_TALL_TO_STAND)(
  "parkour: %s under the three-block tunnel",
  (_name, appearance) => {
    const { tunnel } = course;
    const runnerAt = (x: number) =>
      createParkourRunner([x, 0, tunnel.lane_z], { appearance });
    /** Some of the footprint is still under the roof. */
    const underTheRoof = (runner: IParkourRunner): boolean => {
      const x = runner.position()[0];
      return x + r > tunnel.min_x && x - r < tunnel.max_x;
    };

    test("is too tall to stand in it, but not to crouch", () => {
      const { body } = runnerAt(tunnel.start[0]);
      expect(body.height).toBeGreaterThan(tunnel.ceiling_y);
      expect(body.crouch_height).toBeLessThan(tunnel.ceiling_y);
    });

    test("walking in standing up stops it at the mouth", () => {
      const runner = runnerAt(tunnel.start[0]);
      runner.hold(walkEast, 240);
      expect(runner.position()[0] + r).toBeCloseTo(
        tunnel.min_x - CONTACT_SKIN,
        6,
      );
      expect(runner.crouching()).toBe(false);
      expect(runner.violations).toEqual([]);
    });

    test("crouch-walks through it end to end, creeping", () => {
      const runner = runnerAt(tunnel.start[0]);
      const steps = runner.hold(
        crouchEast,
        1200,
        (at) => at.position()[0] > tunnel.max_x + 1,
      );
      expect(steps).toBeLessThan(1200);
      expect(runner.maxFeetY).toBe(0);
      expect(runner.violations).toEqual([]);
    });

    test("letting go of crouch under the roof keeps it crouched", () => {
      const runner = runnerAt(tunnel.start[0]);
      runner.hold(crouchEast, 1200, (at) => at.position()[0] > tunnel.min_x + 3);
      // Let go of everything and wait: the roof holds the crouch
      for (let step = 0; step < 120; step++) {
        runner.step(standStill);
        expect(runner.crouching()).toBe(true);
      }
      expect(runner.position()[1] + runner.body.crouch_height).toBeLessThan(
        tunnel.ceiling_y,
      );
      expect(runner.violations).toEqual([]);
    });

    test("held down, it creeps on at crouching speed and stands up once it is out", () => {
      const runner = runnerAt(tunnel.start[0]);
      runner.hold(crouchEast, 1200, (at) => at.position()[0] > tunnel.min_x + 3);
      // Only walking — no crouch key — from here on
      let stoodUpAt: number | null = null;
      for (let step = 0; step < 1200 && stoodUpAt === null; step++) {
        const wasUnderTheRoof: boolean = underTheRoof(runner);
        runner.step(walkEast);
        if (wasUnderTheRoof) {
          expect(runner.crouching()).toBe(true);
          expect(horizontalSpeed(runner)).toBeLessThanOrEqual(CROUCH_SPEED + 1e-9);
        } else if (!runner.crouching()) {
          stoodUpAt = runner.position()[0];
        }
      }
      // Out from under it, whole body clear of the roof, and upright again
      expect(stoodUpAt).not.toBeNull();
      expect(stoodUpAt! - r).toBeGreaterThanOrEqual(tunnel.max_x);
      runner.hold(walkEast, 60);
      expect(horizontalSpeed(runner)).toBeCloseTo(WALK_SPEED, 3);
      expect(runner.violations).toEqual([]);
    });

    test("held down, sprinting does not stand it up or speed it up", () => {
      const runner = runnerAt(tunnel.start[0]);
      runner.hold(crouchEast, 1200, (at) => at.position()[0] > tunnel.min_x + 3);
      runner.hold(parkourInput({ sprint: true }), 30);
      expect(runner.crouching()).toBe(true);
      expect(horizontalSpeed(runner)).toBeLessThanOrEqual(CROUCH_SPEED + 1e-9);
      expect(runner.violations).toEqual([]);
    });

    test("a jump while crouched in it bumps the crouched head on the roof", () => {
      const runner = runnerAt(tunnel.min_x + 3);
      runner.hold(parkourInput({ moveForward: false, crouch: true }), 5);
      runner.hold(parkourInput({ moveForward: false, jump: true }), 120);
      expect(runner.crouching()).toBe(true);
      expect(runner.maxFeetY + runner.body.crouch_height).toBeLessThanOrEqual(
        tunnel.ceiling_y + 1e-9,
      );
      expect(runner.violations).toEqual([]);
    });
  },
);

describe("parkour: crouching under the beam", () => {
  const { beam } = course;
  const appearance = { height: 1.1 };

  test("a character too tall to walk under it crouches under it", () => {
    const runner = createParkourRunner(beam.start, { appearance });
    const steps = runner.hold(
      crouchEast,
      1200,
      (at) => at.position()[0] > beam.beam_x + 3,
    );
    expect(steps).toBeLessThan(1200);
    expect(runner.violations).toEqual([]);
  });

  test("stopped with only part of its body under the beam, it still cannot stand", () => {
    const runner = createParkourRunner(beam.start, { appearance });
    // Just far enough in for the leading edge of the body to be under it
    runner.hold(crouchEast, 1200, (at) => at.position()[0] + r > beam.beam_x + 0.2);
    runner.hold(standStill, 60);
    expect(runner.crouching()).toBe(true);
    expect(runner.violations).toEqual([]);
  });
});

describe("parkour: characters who fit standing are never held down", () => {
  test("the default character walks the tunnel upright", () => {
    const { tunnel } = course;
    const runner = createParkourRunner(tunnel.start);
    for (let step = 0; step < 600 && runner.position()[0] < tunnel.max_x + 1; step++) {
      runner.step(walkEast);
      expect(runner.crouching()).toBe(false);
    }
    expect(runner.position()[0]).toBeGreaterThan(tunnel.max_x + 1);
  });

  test("it crouches when asked, anywhere, and stands again when let go", () => {
    const runner = createParkourRunner(course.tunnel.start);
    runner.step(crouchEast);
    expect(runner.crouching()).toBe(true);
    runner.step(walkEast);
    expect(runner.crouching()).toBe(false);
  });
});
