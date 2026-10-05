// castle-stairs-walk.test.ts
//
// An abandoned castle's stairs are walked, not jumped: a player body
// stepped through the shared movement physics up the gate's stairs into the
// courtyard, and up each flight inside the curtain wall onto the walk —
// half a block at a time, always standing on something, never inside a
// block.

import { describe, expect, test } from "bun:test";
import {
  blockCellKey,
  blockCellMinCorner,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { blockFacingStep } from "@/Blocks/block-facing";
import { createWorldCollision } from "@/Blocks/block-collision";
import type { TerrainDefinition } from "@/Terrain";
import {
  fullSprintStamina,
  SPRINT_STAMINA_BASE_MAX,
  stepPlayerMovement,
  type IPlayerMovementStepState,
} from "@/physics";
import type { IWorldCollision } from "@/physics/collision";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import {
  blockOverlapDepth,
  headingTowards,
  parkourInput,
} from "@/tests/parkour-runner";
import {
  ABANDONED_CASTLE,
  planCastleSite,
  structureBlocks,
  type ICastleSiteChunk,
  type IStructurePlan,
  type TCastleSiteGround,
} from "../index";

const CHUNK_SIZE = 10;
const W: number = ABANDONED_CASTLE.castle.wall_height;
const BODY = getPlayerCollisionBody(null);

/** Ground stepping down a level every other chunk eastward, within the plinth's reach. */
const steppedGround: TCastleSiteGround = (chunk_x): ICastleSiteChunk => {
  const level: number = 3 - (Math.floor(chunk_x / 2) % 3 + 3) % 3;
  return { buildable: true, base_cell_y: level, top_cell_y: level };
};

const PLANS: IStructurePlan[] = Array.from({ length: 6 }, (_, index) => {
  const plan = planCastleSite(ABANDONED_CASTLE, 2000 + index * 7919, 40, 40, CHUNK_SIZE, steppedGround);
  if (!plan) {
    throw new Error("expected a castle site");
  }
  return plan;
});

interface ICastleWorld {
  blocks: WorldBlockDefinition[];
  cells: Map<string, WorldBlockDefinition>;
  collision: IWorldCollision;
}

/** A castle's blocks over flat ground at `ground_y`. */
function castleWorld(plan: IStructurePlan, ground_y: number): ICastleWorld {
  const site = plan.site!;
  const ground: TerrainDefinition = {
    type: "terrain",
    terrain_type: "GRASS",
    geometry_type: "flat",
    id: "11111111-1111-4111-8111-111111111111",
    width: site.size_x + 40,
    length: site.size_z + 40,
    origin: [site.min_x - 20, ground_y, site.min_z - 20],
  };
  const blocks = structureBlocks(plan);
  return {
    blocks,
    cells: new Map(blocks.map((block) => [blockCellKey(...block.position), block])),
    collision: createWorldCollision([ground], blocks, CHUNK_SIZE),
  };
}

interface IWalk {
  position: [number, number, number];
  /** The feet's height after every step. */
  heights: number[];
  /** Steps on which the body passed into a block. */
  overlaps: string[];
}

/** Walk from `start` along (dx, dz) until `until` holds (or 600 steps pass). */
function walk(
  world: ICastleWorld,
  start: [number, number, number],
  [dx, dz]: readonly [number, number],
  until: (position: readonly [number, number, number]) => boolean,
): IWalk {
  const input = parkourInput({ cameraYaw: headingTowards(dx, dz) });
  // Only the blocks near the way can be walked into
  const nearby = world.blocks.filter(
    (block) =>
      Math.abs(block.position[0] + 0.5 - start[0]) < 12 &&
      Math.abs(block.position[2] + 0.5 - start[2]) < 12,
  );
  let state: IPlayerMovementStepState = {
    position: [...start],
    velocity: [0, 0, 0],
    stamina: fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
  };
  const heights: number[] = [];
  const overlaps: string[] = [];
  for (let step = 0; step < 600 && !until(state.position); step++) {
    const { position, velocity, stamina } = stepPlayerMovement(input, state, {
      world: world.collision,
      body: BODY,
      maxStamina: SPRINT_STAMINA_BASE_MAX,
    });
    state = { position, velocity, stamina };
    heights.push(position[1]);
    for (const block of nearby) {
      if (blockOverlapDepth(position, BODY, block) > 1e-4) {
        overlaps.push(`step ${step}: into ${block.position} at ${position}`);
      }
    }
  }
  return { position: state.position, heights, overlaps };
}

/** Standing on a tread or a step after every step: never off the ground. */
const planted = (heights: readonly number[]): boolean =>
  heights.every((y) => Number.isInteger(y * 2));

const isStair = (block: WorldBlockDefinition): boolean => block.block_type === "STONE_STAIRS";

describe("walking an abandoned castle's stairs", () => {
  test("the gate's stairs lead up from the ground through the gate into the courtyard", () => {
    for (const plan of PLANS) {
      const site = plan.site!;
      const gate = structureBlocks(plan).filter(
        (block) => isStair(block) && block.position[1] <= site.floor_y,
      );
      const [dx, dz] = blockFacingStep(gate[0]!.facing!);
      // The middle of the flight's width, at its foot
      const across = (block: WorldBlockDefinition): number =>
        dz !== 0 ? block.position[0] : block.position[2];
      const lines: number[] = [...new Set(gate.map(across))].sort((a, b) => a - b);
      const middle: number = lines[Math.floor(lines.length / 2)]!;
      const flight = gate
        .filter((block) => across(block) === middle)
        .sort((a, b) => a.position[1] - b.position[1]);
      const foot = flight[0]!;
      const top = flight[flight.length - 1]!;
      expect(top.position[1]).toBe(site.floor_y);

      const world = castleWorld(plan, blockCellMinCorner(foot.position[1]));
      const start: [number, number, number] = [
        foot.position[0] + 0.5 + 2 * dx,
        blockCellMinCorner(foot.position[1]),
        foot.position[2] + 0.5 + 2 * dz,
      ];
      // In through the gate, four blocks past the top step
      const past = (position: readonly [number, number, number]): boolean =>
        (top.position[0] + 0.5 - position[0]) * dx + (top.position[2] + 0.5 - position[2]) * dz > 4;
      const result = walk(world, start, [-dx, -dz], past);
      expect(past(result.position)).toBeTrue();
      expect(result.position[1]).toBe(site.floor_y + 1);
      expect(planted(result.heights)).toBeTrue();
      expect(result.overlaps).toEqual([]);
    }
  });

  test("each flight inside the curtain wall climbs to the top of the wall, and out onto the walk", () => {
    let flights = 0;
    for (const plan of PLANS) {
      const site = plan.site!;
      const walk_y: number = site.floor_y + W + 1;
      const world = castleWorld(plan, Math.min(...site.ground.cell_y));
      const feet = structureBlocks(plan).filter(
        (block) => isStair(block) && block.position[1] === site.floor_y + 1,
      );
      for (const foot of feet) {
        flights++;
        const [dx, dz] = blockFacingStep(foot.facing!);
        const start: [number, number, number] = [
          foot.position[0] + 0.5 + 2 * dx,
          site.floor_y + 1,
          foot.position[2] + 0.5 + 2 * dz,
        ];
        const up = walk(world, start, [-dx, -dz], (position) => position[1] >= walk_y);
        expect(up.position[1]).toBe(walk_y);
        expect(planted(up.heights)).toBeTrue();
        expect([...new Set(up.heights)].filter((y) => y > site.floor_y + 1)).toEqual(
          Array.from({ length: 2 * W }, (_, half) => site.floor_y + 1.5 + half / 2),
        );
        expect(up.overlaps).toEqual([]);

        // The walk is beside the top step: step sideways onto it
        const top = up.position;
        const sideways = ([[dz, dx], [-dz, -dx]] as const).find(([sx, sz]) => {
          const block = world.cells.get(
            blockCellKey(Math.floor(top[0]) + sx, site.floor_y + W, Math.floor(top[2]) + sz),
          );
          return block !== undefined && getBlockTypeDefinition(block.block_type).solid;
        });
        expect(sideways).toBeDefined();
        const across = walk(world, top, sideways!, (position) =>
          Math.abs(position[0] - top[0]) + Math.abs(position[2] - top[2]) > 1.5,
        );
        expect(across.position[1]).toBe(walk_y);
        expect(across.overlaps).toEqual([]);
      }
    }
    expect(flights).toBe(2 * PLANS.length);
  });
});
