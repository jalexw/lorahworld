import { describe, expect, test } from "bun:test";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { isDungeonBlockType } from "@/Blocks/dungeon-block-types";
import {
  CASTLE_DRAWBRIDGE_WIDTH,
  DEMON_CASTLE,
  dungeonObjectiveTargets,
  dungeonTileGround,
  exitGateRoomTiles,
  isDungeonWallTile,
  planCastle,
  resolveDungeonLayout,
  type DungeonTile,
  type ICastleDungeonLayoutSpec,
  type IDungeonLayout,
} from "@/Dungeons";
import { createSeededRandom, hashLatticeSeed } from "@/Terrain/ChunkTerrainGenerator/seeded-random";

const SEEDS = [0, 1, 2, 3, 7, 42, 1234, 99_999, 0xdeadbeef, 2 ** 31 + 5];
const spec = DEMON_CASTLE.layout as ICastleDungeonLayoutSpec;
const key = (tile: DungeonTile): string => `${tile[0]},${tile[1]}`;

function castle(seed: number): IDungeonLayout {
  return resolveDungeonLayout("demon_castle", seed);
}

/** The plan the layout for a seed was built from (the same first rolls). */
function planFor(seed: number) {
  return planCastle(spec, createSeededRandom(hashLatticeSeed(seed, 0, 0xca57e1)));
}

function groundAt(layout: IDungeonLayout, tile: DungeonTile) {
  return dungeonTileGround(layout, DEMON_CASTLE.floor_terrain_type, tile[0], tile[1]);
}

/**
 * How high a player stands on each tile: the ground, or the top of the
 * solid blocks stacked on it from there (the drawbridge, a step out of the
 * moat, a stair) — not a lintel high over a gate; null for a wall.
 */
function standingHeights(layout: IDungeonLayout): (tile: DungeonTile) => number | null {
  const solid = new Map<string, Set<number>>();
  for (const block of layout.features!.blocks) {
    if (getBlockTypeDefinition(block.block_type).solid) {
      const ups = solid.get(key(block.tile)) ?? new Set<number>();
      ups.add(block.up);
      solid.set(key(block.tile), ups);
    }
  }
  return (tile) => {
    if (isDungeonWallTile(layout, tile[0], tile[1])) return null;
    const ground: number = groundAt(layout, tile).level;
    const ups = solid.get(key(tile));
    // The stack from the lowest block up, if it starts within a step of
    // the ground (sunk planks and steps lie lower than the floor)
    let top: number = ups ? Math.min(...ups) : Infinity;
    if (top > ground + 1) return ground;
    while (ups!.has(top)) top += 1;
    return Math.max(ground, top);
  };
}

function standingHeight(layout: IDungeonLayout, tile: DungeonTile): number | null {
  return standingHeights(layout)(tile);
}

/** The tiles reachable from `start` climbing at most `rise` and dropping at most `drop` per step. */
function reachable(
  layout: IDungeonLayout,
  start: DungeonTile,
  rise: number,
  drop: number = Infinity,
): Set<string> {
  const heightOf = standingHeights(layout);
  const seen = new Set<string>([key(start)]);
  const queue: DungeonTile[] = [start];
  for (let head = 0; head < queue.length; head++) {
    const tile = queue[head]!;
    const here = heightOf(tile)!;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const next: DungeonTile = [tile[0] + dc, tile[1] + dr];
      const there = heightOf(next);
      if (there === null || seen.has(key(next)) || there - here > rise || here - there > drop) continue;
      seen.add(key(next));
      queue.push(next);
    }
  }
  return seen;
}

describe("the Demon King's Castle", () => {
  test("is the same castle for a seed, and another for another seed", () => {
    expect(castle(5).walls).toEqual(resolveDungeonLayout("demon_castle", 5).walls);
    const rolled = SEEDS.map((seed) => castle(seed));
    expect(new Set(rolled.map((layout) => `${layout.width}x${layout.depth}:${layout.monsters.length}`)).size).toBeGreaterThan(3);
  });

  test("asks only for the Demon King, who stands before his throne", () => {
    expect(DEMON_CASTLE.objective).toBe("slay_bosses");
    for (const seed of SEEDS) {
      const layout = castle(seed);
      const plan = planFor(seed);
      const targets = dungeonObjectiveTargets("slay_bosses", layout);
      expect(targets.map((target) => target.mob_type_id)).toEqual(["demon_king"]);
      expect(targets[0]!.tile).toEqual(plan.boss);
      const throne = layout.features!.blocks.find((block) => block.block_type === "DEMON_THRONE")!;
      expect(throne.tile).toEqual(plan.throne);
      expect(layout.monsters.length).toBeGreaterThanOrEqual(20);
      for (const { mob_type_id } of layout.monsters) {
        expect(getMobTypeDefinition(mob_type_id).temperament).toBe("hostile");
      }
    }
  });

  test("is ringed by a moat of water too deep to jump out of, the castle's floor level with the banks", () => {
    for (const seed of SEEDS) {
      const layout = castle(seed);
      const plan = planFor(seed);
      for (let row = plan.moat.row; row < plan.moat.row + plan.moat.depth; row++) {
        for (let col = plan.moat.col; col < plan.moat.col + plan.moat.width; col++) {
          const inCastle =
            col >= plan.castle.col && col < plan.castle.col + plan.castle.width &&
            row >= plan.castle.row && row < plan.castle.row + plan.castle.depth;
          const ground = groundAt(layout, [col, row]);
          if (inCastle) {
            if (!isDungeonWallTile(layout, col, row)) expect(ground.level).toBe(0);
          } else {
            expect(ground).toEqual({ level: -spec.moat_depth, terrain_type: "OCEAN" });
          }
        }
      }
      expect(spec.moat_depth).toBeGreaterThanOrEqual(2);
      // Nothing that stands anywhere is sunk, and the rim is never reshaped
      for (const tile of [...layout.monsters.map((m) => m.tile), ...layout.entry, layout.exit, ...layout.braziers]) {
        expect(groundAt(layout, tile).level).toBe(0);
      }
    }
  });

  test("is reached over the drawbridge on foot, without a jump, from the shore to the throne", () => {
    for (const seed of SEEDS) {
      const layout = castle(seed);
      const plan = planFor(seed);
      const walkable = reachable(layout, layout.entry[0]!, 0, 0);
      for (const { tile } of layout.monsters) {
        expect({ seed, tile, reached: walkable.has(key(tile)) }).toEqual({ seed, tile, reached: true });
      }
      expect(walkable.has(key(layout.exit))).toBe(true);
      // ...and never through the water: the bridge's planks carry you over it
      const heightOf = standingHeights(layout);
      for (const tile of walkable) {
        const [col, row] = tile.split(",").map(Number) as [number, number];
        expect(heightOf([col, row])).toBe(0);
      }
      const bridge = layout.features!.blocks.filter((block) => block.block_type === "DRAWBRIDGE");
      expect(bridge).toHaveLength(plan.moat_width * CASTLE_DRAWBRIDGE_WIDTH);
      expect(bridge.every((block) => block.up === -1)).toBe(true);
      // Railed along both edges, all the way across, facing out over the water
      const railing = layout.features!.blocks.filter((block) => block.block_type === "DRAWBRIDGE_RAILING");
      const half = Math.floor(CASTLE_DRAWBRIDGE_WIDTH / 2);
      expect(railing).toHaveLength(plan.moat_width * 2);
      for (const rail of railing) {
        expect(rail.up).toBe(0);
        expect(Math.abs(rail.tile[0] - plan.gate_col)).toBe(half);
        expect(rail.facing).toBe(rail.tile[0] < plan.gate_col ? "west" : "east");
        expect(heightOf(rail.tile)).toBeGreaterThan(0);
      }
      // ...leaving the gate's width to walk across
      for (let row = plan.castle.row + plan.castle.depth; row < plan.approach.row; row++) {
        for (let col = plan.gate_col - half + 1; col < plan.gate_col + half; col++) {
          expect(walkable.has(key([col, row]))).toBe(true);
        }
      }
    }
  });

  test("anyone who falls in the moat can climb out by its steps", () => {
    for (const seed of SEEDS) {
      const layout = castle(seed);
      const plan = planFor(seed);
      // A jump clears one block, not two
      const sides: DungeonTile[] = [
        [plan.moat.col + 1, plan.castle.row + 5],
        [plan.moat.col + plan.moat.width - 2, plan.castle.row + 5],
        [plan.castle.col + 5, plan.moat.row + 1],
        [plan.castle.col + 5, plan.moat.row + plan.moat.depth - 2],
      ];
      for (const start of sides) {
        expect(standingHeight(layout, start)).toBe(-spec.moat_depth);
        const climbed = reachable(layout, start, 1);
        expect(climbed.has(key(layout.entry[0]!))).toBe(true);
        // ...but not without the steps
        expect(reachable({ ...layout, features: { ...layout.features!, blocks: [] } }, start, 1).has(key(layout.entry[0]!))).toBe(false);
      }
    }
  });

  test("keeps the way out's ground clear, and stands no furniture in a wall", () => {
    for (const seed of SEEDS) {
      const layout = castle(seed);
      const gate = new Set(exitGateRoomTiles(layout.exit).map(key));
      for (const block of layout.features!.blocks) {
        if (block.up >= 0) {
          expect(gate.has(key(block.tile))).toBe(false);
          expect(isDungeonWallTile(layout, block.tile[0], block.tile[1])).toBe(false);
        }
      }
      for (const [index, column] of layout.features!.wall_columns) {
        expect(layout.walls[index]).toBe(1);
        expect(column.height).toBeGreaterThanOrEqual(DEMON_CASTLE.wall_height - 1);
        expect(isDungeonBlockType(column.block_type)).toBe(true);
      }
      expect(layout.features!.blocks.every((block) => isDungeonBlockType(block.block_type))).toBe(true);
    }
  });
});
