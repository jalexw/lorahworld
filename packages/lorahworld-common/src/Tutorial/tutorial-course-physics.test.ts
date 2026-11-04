// tutorial-course-physics.test.ts
//
// The tutorial vale walked with the shared movement physics: the terrace is
// only reached by jumping up its steps (never walked up, never jumped onto
// over its wall — not even from the top of a fence, a lamp post or a door
// step built near it), and however a player scrambles up the valley's walls —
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
import { VALLEY_CRAG_BAND, VALLEY_TERRACE, VALLEY_TERRACE_STEPS } from "./valley/valley-plan";
import { valleyBlocks } from "./valley/valley-blocks";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { valleyEdgeDistance } from "./valley/valley-spine";
import { valleyGroundHeight } from "./valley/valley-ground";
import { valleyCragBounds } from "./valley/valley-crags";
import { blockCellChunkId, blockCellKey } from "@/Blocks/Block";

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

  test("cannot be jumped onto from anything built near it on the village's side — a fence, a lamp post, a door step", () => {
    // Every block a player could hop up onto from the floor near the
    // terrace (a block high, nothing over it), outside its wall and its
    // steps, on the sides a player comes to before climbing it — not past
    // its far end, where the course leaves it for the rift
    const { min_x, min_z, max_x, max_z, height } = VALLEY_TERRACE;
    const steps = new Set(VALLEY_TERRACE_STEPS.map(([x, , z]) => `${x},${z}`));
    const solid = new Set(
      valleyBlocks()
        .filter((block) => getBlockTypeDefinition(block.block_type).solid)
        .map((block) => blockCellKey(...block.position)),
    );
    const footholds = valleyBlocks().filter((block) => {
      const [x, y, z] = block.position;
      const outside = Math.max(min_x - x, x - max_x, min_z - z, z - max_z);
      return (
        y === 0 &&
        x <= max_x &&
        outside >= 1 &&
        outside <= NEAR_TERRACE &&
        !steps.has(`${x},${z}`) &&
        solid.has(blockCellKey(x, 0, z)) &&
        !solid.has(blockCellKey(x, 1, z))
      );
    });
    expect(footholds.length).toBeGreaterThan(0);
    const onTerrace = (p: readonly number[]): boolean =>
      p[0]! > min_x + 1 && p[0]! < max_x && p[2]! > min_z + 1 && p[2]! < max_z && p[1]! >= height - 0.01;
    for (const { position: [x, , z] } of footholds) {
      // Towards the nearest point of the terrace's top
      const tx = Math.max(min_x + 1.5, Math.min(max_x - 0.5, x + 0.5));
      const tz = Math.max(min_z + 1.5, Math.min(max_z - 0.5, z + 0.5));
      for (const sprint of [false, true]) {
        for (const delay of [0, 8, 20]) {
          const reached = leap([x + 0.5, 1, z + 0.5], [tx - x - 0.5, tz - z - 0.5], sprint, delay, onTerrace);
          expect(reached ? `${x},${z} reaches the terrace` : "").toBe("");
        }
      }
    }
  });
});

/** How far out from the terrace's wall nothing built may let a player jump onto it. */
const NEAR_TERRACE = 6;

/** Jump from `start` towards (dx, dz) after `delay` frames; whether `reached` ever holds. */
function leap(
  start: readonly [number, number, number],
  [dx, dz]: readonly [number, number],
  sprint: boolean,
  delay: number,
  reached: (position: readonly number[]) => boolean,
): boolean {
  let step: IPlayerMovementStepState = {
    position: [...start],
    velocity: [0, 0, 0],
    stamina: fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
  };
  for (let i = 0; i < 150; i++) {
    const input = parkourInput({ cameraYaw: headingTowards(dx, dz), jump: i >= delay, sprint });
    const next = stepPlayerMovement(input, step, { world, body: BODY, maxStamina: SPRINT_STAMINA_BASE_MAX });
    step = { position: next.position, velocity: next.velocity, stamina: next.stamina };
    if (reached(step.position)) {
      return true;
    }
  }
  return false;
}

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
