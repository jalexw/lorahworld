// castle-ramparts.test.ts
//
// The Demon King's castle's ramparts in its generated dungeon world, walked
// with the shared movement physics: the wall walk all the way round behind
// its parapet, the stairs up to it, the gate under the walk's lintel — for
// players and monsters alike.

import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import { dungeonBuilder } from "@/tests/dungeon-test-world";
import { blockOverlapDepth, headingTowards, parkourInput } from "@/tests/parkour-runner";
import type { WorldBlockDefinition } from "@/Blocks/Block";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { createSeededRandom, hashLatticeSeed } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import { hashStringToSeed } from "@/Terrain/ChunkTerrainGenerator/noise";
import {
  fullSprintStamina,
  SPRINT_STAMINA_BASE_MAX,
  stepPlayerMovement,
  type IPlayerMovementStepState,
} from "@/physics";
import {
  ceilingHeightAbove,
  floorHeightBelow,
  isPointInsideSolid,
  type IWorldCollision,
} from "@/physics/collision";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import { worldCollisionForGameState } from "@/GameState/ground-sampler";
import { mobStandingHeight, moveAlongTerrain } from "@/GameState/simulation/mob-movement";
import { DEMON_CASTLE } from "../dungeons/demon-castle";
import { DUNGEON_FLOOR_Y, dungeonTileCentre, type DungeonTile } from "../DungeonLayout";
import type { ICastleDungeonLayoutSpec } from "./CastleLayoutSpec";
import { planCastle, type ICastlePlan } from "./castle-plan";
import { rectTiles } from "./castle-geometry";
import { castleEdgeDistance } from "./castle-wall-walk";

const spec = DEMON_CASTLE.layout as ICastleDungeonLayoutSpec;
const W: number = DEMON_CASTLE.wall_height;
const WALK_Y: number = DUNGEON_FLOOR_Y + W;
const BODY = getPlayerCollisionBody(null);

const builder = dungeonBuilder({ dungeon_type_id: "demon_castle", join: false, stream_radius: 7 });
const state = builder.exportState();
const world: IWorldCollision = worldCollisionForGameState(state, MockServerConfig.chunk_size);
const blocks: WorldBlockDefinition[] = Object.values(state.blocks.blocks);
const plan: ICastlePlan = planCastle(
  spec,
  createSeededRandom(hashLatticeSeed(hashStringToSeed(state.world), 0, 0xca57e1)),
);
const T: number = plan.curtain_thickness;

const centre = (tile: DungeonTile): [number, number, number] => dungeonTileCentre(tile);

/** Walk a player body from `start` along (dx, dz) until `until` holds (or 900 steps pass). */
function walk(
  start: readonly [number, number, number],
  [dx, dz]: readonly [number, number],
  until: (position: readonly [number, number, number]) => boolean,
) {
  const input = parkourInput({ cameraYaw: headingTowards(dx, dz) });
  const near = (block: WorldBlockDefinition): boolean =>
    Math.abs(block.position[0] + 0.5 - start[0]) < 40 && Math.abs(block.position[2] + 0.5 - start[2]) < 40;
  const nearby = blocks.filter(near);
  let state: IPlayerMovementStepState = {
    position: [...start],
    velocity: [0, 0, 0],
    stamina: fullSprintStamina(SPRINT_STAMINA_BASE_MAX),
  };
  const heights: number[] = [];
  const overlaps: string[] = [];
  for (let step = 0; step < 900 && !until(state.position); step++) {
    const next = stepPlayerMovement(input, state, { world, body: BODY, maxStamina: SPRINT_STAMINA_BASE_MAX });
    state = { position: next.position, velocity: next.velocity, stamina: next.stamina };
    heights.push(next.position[1]);
    for (const block of nearby) {
      if (blockOverlapDepth(next.position, BODY, block) > 1e-4) {
        overlaps.push(`step ${step}: into ${block.block_type} ${block.position} at ${next.position}`);
      }
    }
  }
  return { position: state.position, heights, overlaps };
}

/** Whether a tile of the walk can be stood on at the walk's height, with room overhead. */
function isWalkable([col, row]: DungeonTile): boolean {
  const [x, , z] = centre([col, row]);
  return (
    floorHeightBelow(world, x, z, WALK_Y + 0.1) === WALK_Y &&
    ceilingHeightAbove(world, x, z, WALK_Y) >= WALK_Y + BODY.height
  );
}

describe("the Demon King's castle's ramparts", () => {
  test("the wall walk runs all the way round — through every tower and over the gate — behind a parapet too high to jump", () => {
    const band: DungeonTile[] = rectTiles(plan.castle).filter(([col, row]) => {
      const distance: number = castleEdgeDistance(plan, col, row);
      return distance >= 1 && distance < T;
    });
    expect(band.every(isWalkable)).toBe(true);
    // One ring
    const key = ([col, row]: DungeonTile): string => `${col},${row}`;
    const walkable = new Set(band.map(key));
    const seen = new Set<string>([key(band[0]!)]);
    const queue: DungeonTile[] = [band[0]!];
    while (queue.length > 0) {
      const [col, row] = queue.pop()!;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const next: DungeonTile = [col + dc, row + dr];
        if (walkable.has(key(next)) && !seen.has(key(next))) {
          seen.add(key(next));
          queue.push(next);
        }
      }
    }
    expect(seen.size).toBe(walkable.size);
    // The parapet: solid two blocks over the walk along the whole outer edge
    for (const tile of rectTiles(plan.castle).filter(([col, row]) => castleEdgeDistance(plan, col, row) === 0)) {
      const [x, , z] = centre(tile);
      expect(isPointInsideSolid(world, x, WALK_Y + 0.5, z)).toBe(true);
      expect(isPointInsideSolid(world, x, WALK_Y + 1.5, z)).toBe(true);
    }
  });

  test("a flight of stairs up each side of the courtyard is walked up onto the walk, and the walk walked through the towers", () => {
    const tops = blocks.filter((block) => block.block_type === "CASTLE_STAIRS" && block.position[1] === WALK_Y - 1);
    expect(tops).toHaveLength(2);
    for (const top of tops) {
      // Two tiles before the flight's foot, walking north up it
      const [x, , z] = top.position;
      const start: [number, number, number] = [x + 0.5, DUNGEON_FLOOR_Y, z + 0.5 + W + 1];
      const up = walk(start, [0, -1], (position) => position[1] >= WALK_Y);
      expect(up.position[1]).toBe(WALK_Y);
      expect(up.heights.every((y) => Number.isInteger(y * 2))).toBe(true);
      expect(up.overlaps).toEqual([]);
      // Onto the walk beside the top step, to its middle...
      const outward: number = x < plan.gate_col ? -1 : 1;
      const middle_x: number = (outward < 0 ? plan.castle.col + 2 : plan.castle.col + plan.castle.width - 3) + 0.5;
      const across = walk(up.position, [outward, 0], (position) => Math.abs(position[0] - middle_x) < 0.1);
      expect(across.position[1]).toBe(WALK_Y);
      // ...and along it north, through every tower in the way, round the corner
      const along = walk([middle_x, WALK_Y, across.position[2]], [0, -1], (position) => position[2] < plan.castle.row + 2.5);
      expect(along.position[2]).toBeLessThan(plan.castle.row + 2.5);
      expect(along.heights.every((y) => y === WALK_Y)).toBe(true);
      expect(along.overlaps).toEqual([]);
    }
  });

  test("players walk in through the gate under the walk's lintel, across the drawbridge, on the level", () => {
    const gate: DungeonTile = [plan.gate_col, plan.castle.row + plan.castle.depth - 1];
    const start = centre([plan.gate_col, plan.approach.row + 1]);
    const into = walk(start, [0, -1], (position) => position[2] < gate[1] - T - 1);
    expect(into.position[2]).toBeLessThan(gate[1] - T - 1);
    expect(into.heights.every((y) => y === DUNGEON_FLOOR_Y)).toBe(true);
    expect(into.overlaps).toEqual([]);
    // The walk passes over the gate: solid overhead in the gateway
    const [x, , z] = centre(gate);
    expect(ceilingHeightAbove(world, x, z, DUNGEON_FLOOR_Y)).toBe(DUNGEON_FLOOR_Y + spec.ramparts.gate_height);
  });

  test("a dread knight walks out through the gate after anyone who flees it", () => {
    const knight = getMobTypeDefinition("dread_knight");
    let position: [number, number, number] = centre([plan.gate_col, plan.castle.row + plan.castle.depth - T - 2]);
    for (let i = 0; i < 200 && position[2] < plan.approach.row + 0.5; i++) {
      position = moveAlongTerrain(position, 0, 0.1, world, mobStandingHeight(knight));
    }
    expect(position[2]).toBeGreaterThanOrEqual(plan.approach.row + 0.5);
    expect(position[1]).toBe(DUNGEON_FLOOR_Y);
  });
});
