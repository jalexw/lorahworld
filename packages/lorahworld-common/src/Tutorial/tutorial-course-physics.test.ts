// tutorial-course-physics.test.ts
//
// The tutorial vale's ledges walked with the shared movement physics: a
// player cannot just walk up them, can jump up each one, drops off their
// far side — and cannot climb back up, nor over the vale's walls.

import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import { tutorialBuilder } from "@/tests/tutorial-test-world";
import { headingTowards, parkourInput } from "@/tests/parkour-runner";
import {
  fullSprintStamina,
  SPRINT_STAMINA_BASE_MAX,
  stepPlayerMovement,
  type IPlayerMovementStepState,
} from "@/physics";
import type { IWorldCollision } from "@/physics/collision";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import { worldCollisionForGameState } from "@/GameState/ground-sampler";

const BODY = getPlayerCollisionBody(null);
const state = tutorialBuilder({ join: false }).exportState();
const world: IWorldCollision = worldCollisionForGameState(state, MockServerConfig.chunk_size);

/** Walk a player body along (dx, dz) for `seconds`, jumping whenever it can if told to. */
function walk(
  start: readonly [number, number, number],
  [dx, dz]: readonly [number, number],
  opts: { jump: boolean; seconds?: number },
): { end: [number, number, number]; highest: number; furthest_x: number; least_x: number; least_z: number } {
  const input = parkourInput({ cameraYaw: headingTowards(dx, dz), jump: opts.jump });
  let step: IPlayerMovementStepState = {
    position: [...start],
    velocity: [0, 0, 0],
    stamina: fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
  };
  let highest = start[1];
  let furthest_x = start[0];
  let least_x = start[0];
  let least_z = start[2];
  for (let i = 0; i < 60 * (opts.seconds ?? 6); i++) {
    const next = stepPlayerMovement(input, step, { world, body: BODY, maxStamina: SPRINT_STAMINA_BASE_MAX });
    step = { position: next.position, velocity: next.velocity, stamina: next.stamina };
    highest = Math.max(highest, next.position[1]);
    furthest_x = Math.max(furthest_x, next.position[0]);
    least_x = Math.min(least_x, next.position[0]);
    least_z = Math.min(least_z, next.position[2]);
  }
  return { end: [...step.position], highest, furthest_x, least_x, least_z };
}

describe("the tutorial's ledges, walked", () => {
  const onThePath: [number, number, number] = [20.5, 0, 5.5];

  test("cannot be walked up without jumping", () => {
    const { furthest_x, highest } = walk(onThePath, [1, 0], { jump: false });
    expect(highest).toBeLessThan(0.5);
    // Stopped against the first ledge's face (x 24)
    expect(furthest_x).toBeLessThan(24);
  });

  test("are jumped up one at a time, and dropped off on their far side", () => {
    const { highest, end } = walk(onThePath, [1, 0], { jump: true, seconds: 8 });
    // Up on the top ledge (two levels) at some point...
    expect(highest).toBeGreaterThanOrEqual(2);
    // ...and down off its far side, against the vale's east wall
    expect(end[0]).toBeGreaterThan(34);
    expect(end[1]).toBeLessThan(1.3);
  });

  test("cannot be climbed back up from the far side", () => {
    const { least_x, highest } = walk([36.5, 0, 5.5], [-1, 0], { jump: true });
    expect(least_x).toBeGreaterThan(33);
    expect(highest).toBeLessThan(1.5);
  });

  test("keep a player on top inside the vale: its walls are too tall to jump", () => {
    const { least_z, highest } = walk([30.5, 2, 4.5], [0, -1], { jump: true });
    // The wall row is z 0..1: they never get on top of it
    expect(least_z).toBeGreaterThan(1);
    expect(highest).toBeLessThan(2 + 1.5);
  });
});
