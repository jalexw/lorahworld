// tutorial-course-physics.test.ts
//
// The tutorial vale walked with the shared movement physics: the terrace is
// only reached by jumping up its steps (never walked up, never jumped onto
// over its wall), and however a player scrambles up the valley's walls —
// smooth ground is climbed however steep —, the crags on the rim stop them.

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
import { VALLEY_CRAG_BAND, VALLEY_TERRACE } from "./valley/valley-plan";
import { valleyEdgeDistance } from "./valley/valley-spine";
import { valleyGroundHeight } from "./valley/valley-ground";
import { valleyCragBounds } from "./valley/valley-crags";
import { blockCellChunkId } from "@/Blocks/Block";

const BODY = getPlayerCollisionBody(null);
const state = tutorialBuilder({ join: false }).exportState();
const world: IWorldCollision = worldCollisionForGameState(state, MockServerConfig.chunk_size);

interface IWalk {
  end: [number, number, number];
  highest: number;
  furthest_x: number;
  furthest_out: number;
}

/** Walk a player body along (dx, dz) for `seconds`, holding jump and sprint if told to. */
function walk(
  start: readonly [number, number, number],
  [dx, dz]: readonly [number, number],
  opts: { jump: boolean; sprint?: boolean; seconds?: number },
): IWalk {
  const input = parkourInput({ cameraYaw: headingTowards(dx, dz), jump: opts.jump, sprint: opts.sprint ?? false });
  let step: IPlayerMovementStepState = {
    position: [...start],
    velocity: [0, 0, 0],
    stamina: fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
  };
  const result: IWalk = { end: [...start], highest: start[1], furthest_x: start[0], furthest_out: -Infinity };
  for (let i = 0; i < 60 * (opts.seconds ?? 6); i++) {
    const next = stepPlayerMovement(input, step, { world, body: BODY, maxStamina: SPRINT_STAMINA_BASE_MAX });
    step = { position: next.position, velocity: next.velocity, stamina: next.stamina };
    result.highest = Math.max(result.highest, next.position[1]);
    result.furthest_x = Math.max(result.furthest_x, next.position[0]);
    result.furthest_out = Math.max(result.furthest_out, valleyEdgeDistance(next.position[0], next.position[2]));
  }
  result.end = [...step.position];
  return result;
}

describe("the tutorial's terrace, walked", () => {
  const beforeTheSteps: [number, number, number] = [79.5, 0, 36.5];

  test("cannot be walked up its step without jumping", () => {
    const { furthest_x, highest } = walk(beforeTheSteps, [1, 0], { jump: false });
    expect(highest).toBeLessThan(0.5);
    expect(furthest_x).toBeLessThan(VALLEY_TERRACE.min_x - 1);
  });

  test("is jumped up onto, a block at a time, by its steps", () => {
    const { highest, end } = walk(beforeTheSteps, [1, 0], { jump: true, seconds: 4 });
    expect(highest).toBeGreaterThanOrEqual(VALLEY_TERRACE.height);
    expect(end[0]).toBeGreaterThan(VALLEY_TERRACE.min_x + 1);
    expect(end[1]).toBeGreaterThanOrEqual(VALLEY_TERRACE.height - 0.01);
  });

  test("cannot be jumped onto over its wall away from the steps", () => {
    const { furthest_x, highest } = walk([79.5, 0, 27.5], [1, 0], { jump: true });
    expect(highest).toBeLessThan(1.5);
    expect(furthest_x).toBeLessThan(VALLEY_TERRACE.min_x);
  });
});

describe("the valley's walls, scrambled up", () => {
  test("(the whole ring of crags is streamed in for these walks)", () => {
    const { min_x, min_z, max_x, max_z } = valleyCragBounds();
    for (const [x, z] of [[min_x, min_z], [min_x, max_z], [max_x, min_z], [max_x, max_z]] as const) {
      expect(state.terrain.chunks[blockCellChunkId(x, z, MockServerConfig.chunk_size)]).toBeDefined();
    }
  });

  for (const [label, start, heading] of [
    ["north from the village", [62.5, 0, 30.5], [0, -1]],
    ["south from the village", [62.5, 0, 38.5], [0, 1]],
    ["west from the meadow", [14.5, 0, 30.5], [-1, 0]],
    ["east past the rift", [130.5, 0, 28.5], [1, 0]],
  ] as const) {
    test(`stop at the crags on the rim, heading ${label}`, () => {
      const begin: [number, number, number] = [start[0], valleyGroundHeight(start[0], start[2]), start[2]];
      const { furthest_out, highest } = walk(begin, heading, { jump: true, sprint: true, seconds: 20 });
      // Up the walls they go...
      expect(highest).toBeGreaterThan(10);
      // ...but never into (let alone past) the crags
      expect(furthest_out).toBeLessThan(VALLEY_CRAG_BAND[0]);
    });
  }
});
