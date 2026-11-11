import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  blockCellKey,
  createWorldBlockDefinitionSchema,
  getWorldBlockContents,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { blockFacingStep } from "@/Blocks/block-facing";
import { getItemMaxStackSize } from "@/Inventory/inventory-slots";
import {
  ABANDONED_CASTLE,
  abandonedCastleBlocks,
  castleSiteGroundCellY,
  isCellInCastleSite,
  planCastleSite,
  rollAbandonedCastleLayout,
  structureBlocks,
  type ICastleSiteChunk,
  type IStructurePlan,
  type TCastleSiteGround,
} from "../index";
import { castleTileToCell } from "./castle-transform";
import { castleEdgeDistance, castleZoneAt, isCastleWallWalkTile } from "./castle-zones";
import { rectTiles } from "@/Dungeons/castle/castle-geometry";

const CHUNK_SIZE = 10;
/** The castle's masonry cubes (one buried among the others is left out). */
const MASONRY = new Set<string>([
  "STONE_BRICKS",
  "COBBLESTONE",
  "MOSSY_STONE_BRICKS",
  "CRACKED_STONE_BRICKS",
  "CHISELED_STONE_BRICKS",
  "ARROW_SLIT",
]);
const OPAQUE = new Set<string>([...MASONRY, "GRASS_BLOCK", "GRAVEL"]);
/** The blocks hung on a wall, their backs to it. */
const WALL_HUNG = new Set<string>(["IVY", "HERALDIC_BANNER"]);
const blockSchema = createWorldBlockDefinitionSchema(z);

/** Ground stepping down a level every other chunk eastward, within the plinth's reach. */
const steppedGround: TCastleSiteGround = (chunk_x): ICastleSiteChunk => {
  const level: number = 3 - (Math.floor(chunk_x / 2) % 3 + 3) % 3;
  return { buildable: true, base_cell_y: level, top_cell_y: level };
};

function siteFor(world_seed: number, ground: TCastleSiteGround = steppedGround): IStructurePlan {
  const plan = planCastleSite(ABANDONED_CASTLE, world_seed, 40, 40, CHUNK_SIZE, ground);
  if (!plan) {
    throw new Error("expected a castle site");
  }
  return plan;
}

const PLANS: IStructurePlan[] = Array.from({ length: 16 }, (_, index) => siteFor(1000 + index * 7919));

function blockMap(blocks: readonly WorldBlockDefinition[]): Map<string, WorldBlockDefinition> {
  return new Map(blocks.map((block) => [blockCellKey(...block.position), block]));
}

describe("abandoned castle sites", () => {
  test("refuse ground that is unbuildable or too rough for the plinth", () => {
    expect(
      planCastleSite(ABANDONED_CASTLE, 7, 40, 40, CHUNK_SIZE, () => ({
        buildable: false,
        base_cell_y: 0,
        top_cell_y: 0,
      })),
    ).toBeNull();
    const cliff: TCastleSiteGround = (chunk_x) => {
      const level = chunk_x % 2 === 0 ? 0 : ABANDONED_CASTLE.castle.max_foundation_levels + 1;
      return { buildable: true, base_cell_y: level, top_cell_y: level };
    };
    expect(planCastleSite(ABANDONED_CASTLE, 7, 40, 40, CHUNK_SIZE, cliff)).toBeNull();
  });

  test("lay the floor on the highest ground and start the footprint in the chunk that rolled it", () => {
    for (const plan of PLANS) {
      const site = plan.site!;
      expect(Math.floor(site.min_x / CHUNK_SIZE)).toBe(40);
      expect(Math.floor(site.min_z / CHUNK_SIZE)).toBe(40);
      expect(site.floor_y).toBe(Math.max(...site.ground.cell_y));
      expect(isCellInCastleSite(site, plan.anchor[0], plan.anchor[2])).toBeTrue();
    }
  });
});

describe("abandoned castle blocks", () => {
  test("are the same for the same site, schema-valid, one per cell, inside the footprint and never buried", () => {
    for (const plan of PLANS) {
      const blocks = structureBlocks(plan);
      expect(structureBlocks(plan)).toEqual(blocks);
      expect(blockMap(blocks).size).toBe(blocks.length);
      const site = plan.site!;
      for (const block of blocks) {
        expect(blockSchema.safeParse(block).success).toBeTrue();
        const [x, y, z] = block.position;
        expect(isCellInCastleSite(site, x, z)).toBeTrue();
        expect(y).toBeGreaterThanOrEqual(castleSiteGroundCellY(site, x, z));
      }
    }
  });

  test("build in dressed stone, crowned with battlements, with stairs and chests", () => {
    for (const plan of PLANS) {
      const types = new Set(structureBlocks(plan).map((block) => block.block_type));
      for (const type of ["STONE_BRICKS", "COBBLESTONE", "STONE_STAIRS", "STONE_BATTLEMENT", "CHEST"]) {
        expect(types.has(type as never)).toBeTrue();
      }
      for (const type of types) {
        expect(getBlockTypeDefinition(type).unbreakable).toBeUndefined();
      }
    }
  });

  test("nothing floats: every block stands on the ground or something solid, but a lintel or a roof spanning a gap, what hangs on a wall or under the lintel, and a cobweb in a corner", () => {
    for (const plan of PLANS) {
      // Every block it is made of, the hidden ones included
      const blocks = abandonedCastleBlocks(ABANDONED_CASTLE, plan, { keep_hidden: true });
      const cells = blockMap(blocks);
      const site = plan.site!;
      const solidAt = (x: number, y: number, z: number): boolean => {
        const block = cells.get(blockCellKey(x, y, z));
        return block !== undefined && getBlockTypeDefinition(block.block_type).solid;
      };
      for (const block of blocks) {
        const [x, y, z] = block.position;
        const supported: boolean = y === castleSiteGroundCellY(site, x, z) || solidAt(x, y - 1, z);
        const solidSides: number = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].filter(([dx, dz]) => solidAt(x + dx!, y, z + dz!)).length;
        if (WALL_HUNG.has(block.block_type)) {
          // Its back to the wall it hangs on
          const [dx, dz] = blockFacingStep(block.facing!);
          expect(solidAt(x - dx, y, z - dz)).toBeTrue();
        } else if (block.block_type === "IRON_PORTCULLIS") {
          // Hung under the gate's lintel
          expect(solidAt(x, y + 1, z)).toBeTrue();
        } else if (block.block_type === "COBWEB") {
          expect(supported || solidAt(x, y + 1, z) || solidSides >= 2).toBeTrue();
        } else if (OPAQUE.has(block.block_type)) {
          // The gate's lintel and a tower's roof over the wall walk's passage
          const braced: boolean = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(([dx, dz]) => solidAt(x + dx!, y, z + dz!));
          expect(supported || braced).toBeTrue();
        } else {
          expect(supported).toBeTrue();
        }
      }
    }
  });

  test("leave out exactly the masonry hidden inside the walls and the plinth", () => {
    for (const plan of PLANS.slice(0, 4)) {
      const site = plan.site!;
      const all = blockMap(abandonedCastleBlocks(ABANDONED_CASTLE, plan, { keep_hidden: true }));
      const shown = blockMap(structureBlocks(plan));
      expect(shown.size).toBeLessThan(all.size * 0.85);
      const opaqueAt = (x: number, y: number, z: number): boolean => {
        const block = all.get(blockCellKey(x, y, z));
        return block ? OPAQUE.has(block.block_type) : y < castleSiteGroundCellY(site, x, z);
      };
      for (const [key, block] of all) {
        const [x, y, z] = block.position;
        const hidden: boolean =
          OPAQUE.has(block.block_type) &&
          [
            [1, 0, 0],
            [-1, 0, 0],
            [0, 1, 0],
            [0, -1, 0],
            [0, 0, 1],
            [0, 0, -1],
          ].every(([dx, dy, dz]) => opaqueAt(x + dx!, y + dy!, z + dz!));
        expect(shown.has(key)).toBe(!hidden);
      }
    }
  });

  test("hold a full treasure chest at the head of the hall and two or three storeroom chests, each with room above", () => {
    for (const plan of PLANS) {
      const blocks = structureBlocks(plan);
      const cells = blockMap(blocks);
      const chests = blocks.filter((block) => block.block_type === "CHEST");
      expect(chests.length).toBeGreaterThanOrEqual(3);
      expect(chests.length).toBeLessThanOrEqual(4);
      const site = plan.site!;
      const { plan: layout } = rollAbandonedCastleLayout(ABANDONED_CASTLE.castle, site.seed);
      const [tx, tz] = castleTileToCell(site, layout.width, layout.depth, ...layout.throne);
      const treasure = cells.get(blockCellKey(tx, site.floor_y + 1, tz));
      expect(treasure?.block_type).toBe("CHEST");
      for (const chest of chests) {
        const [x, y, z] = chest.position;
        expect(y).toBe(site.floor_y + 1);
        expect(cells.get(blockCellKey(x, y + 1, z))).toBeUndefined();
        const contents = getWorldBlockContents(chest)!;
        const stacks = contents.filter((item) => item !== null);
        expect(stacks.length).toBeGreaterThan(0);
        for (const item of stacks) {
          expect(item!.quantity).toBeLessThanOrEqual(getItemMaxStackSize(item!.item_type_id));
        }
      }
    }
  });

  test("the gate's stairs run down from the floor to the ground, facing out of the castle", () => {
    for (const plan of PLANS) {
      const blocks = structureBlocks(plan);
      const cells = blockMap(blocks);
      const site = plan.site!;
      // The gate stairs climb to the paving; the wall walk's start above it
      const gate = blocks.filter(
        (block) => block.block_type === "STONE_STAIRS" && block.position[1] <= site.floor_y,
      );
      expect(gate.length).toBeGreaterThanOrEqual(3);
      expect(gate.some((stair) => stair.position[1] === site.floor_y)).toBeTrue();
      for (const stair of gate) {
        const [x, y, z] = stair.position;
        // Each step either rests on the ground or has another step a level down in front of it
        const [dx, dz] = blockFacingStep(stair.facing!);
        const next = cells.get(blockCellKey(x + dx, y - 1, z + dz));
        expect(y === castleSiteGroundCellY(site, x, z) || next?.block_type === "STONE_STAIRS").toBeTrue();
      }
    }
  });
});

/** The layout tiles of a plan's castle, turned to world cells, with the zone helpers. */
function layoutOf(plan: IStructurePlan) {
  const site = plan.site!;
  const { plan: layout } = rollAbandonedCastleLayout(ABANDONED_CASTLE.castle, site.seed);
  const toCell = (col: number, row: number) => castleTileToCell(site, layout.width, layout.depth, col, row);
  return { site, layout, toCell };
}

describe("the wall walk", () => {
  const W: number = ABANDONED_CASTLE.castle.wall_height;

  test("runs all the way round on top of the curtain wall — through the towers and over the gate — with headroom everywhere", () => {
    for (const plan of PLANS) {
      const { site, layout, toCell } = layoutOf(plan);
      const cells = blockMap(structureBlocks(plan));
      const walk = rectTiles(layout.castle).filter(([col, row]) =>
        isCastleWallWalkTile(layout, col, row),
      );
      expect(walk.length).toBeGreaterThan(100);
      const walkable = new Set<string>();
      for (const [col, row] of walk) {
        const [x, z] = toCell(col, row);
        const floor = cells.get(blockCellKey(x, site.floor_y + W, z));
        expect(floor && getBlockTypeDefinition(floor.block_type).solid).toBeTrue();
        // Nothing solid overhead (a cobweb up in a passage's corner is no ceiling)
        for (let up = 1; up <= ABANDONED_CASTLE.castle.wall_walk_headroom; up++) {
          const over = cells.get(blockCellKey(x, site.floor_y + W + up, z));
          expect(over === undefined || !getBlockTypeDefinition(over.block_type).solid).toBeTrue();
        }
        walkable.add(`${col},${row}`);
      }
      // One ring: every walk tile reached from any other
      const [first] = walk;
      const seen = new Set<string>([`${first![0]},${first![1]}`]);
      const queue: [number, number][] = [[first![0], first![1]]];
      while (queue.length > 0) {
        const [col, row] = queue.pop()!;
        for (const [dc, dr] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const key = `${col + dc},${row + dr}`;
          if (walkable.has(key) && !seen.has(key)) {
            seen.add(key);
            queue.push([col + dc, row + dr]);
          }
        }
      }
      expect(seen.size).toBe(walkable.size);
    }
  });

  test("is walled on its outer edge by a parapet too high to jump, unbroken all the way round", () => {
    for (const plan of PLANS) {
      const { site, layout, toCell } = layoutOf(plan);
      const all = blockMap(abandonedCastleBlocks(ABANDONED_CASTLE, plan, { keep_hidden: true }));
      for (const [col, row] of rectTiles(layout.castle)) {
        if (castleEdgeDistance(layout, col, row) !== 0) continue;
        const [x, z] = toCell(col, row);
        // Solid from the walk's level two blocks up (a tower stands taller still)
        for (const up of [1, 2]) {
          const block = all.get(blockCellKey(x, site.floor_y + W + up, z));
          expect(block && getBlockTypeDefinition(block.block_type).solid).toBeTrue();
        }
      }
    }
  });

  test("two flights of stairs climb the inside of the curtain wall, the top step coming out on the walk", () => {
    for (const plan of PLANS) {
      const { site, layout, toCell } = layoutOf(plan);
      const cells = blockMap(structureBlocks(plan));
      const tops = structureBlocks(plan).filter(
        (block) => block.block_type === "STONE_STAIRS" && block.position[1] === site.floor_y + W,
      );
      expect(tops).toHaveLength(2);
      for (const stair of structureBlocks(plan).filter(
        (block) => block.block_type === "STONE_STAIRS" && block.position[1] > site.floor_y,
      )) {
        expect(stair.position[1] - site.floor_y).toBeLessThanOrEqual(W);
      }
      const walkCells = new Set(
        rectTiles(layout.castle)
          .filter(([col, row]) => isCastleWallWalkTile(layout, col, row))
          .map(([col, row]) => toCell(col, row).join(",")),
      );
      // No pocket a single tile deep at either end of a flight to snag on
      const solidAt = (x: number, y: number, z: number): boolean => {
        const block = cells.get(blockCellKey(x, y, z));
        return block !== undefined && getBlockTypeDefinition(block.block_type).solid;
      };
      for (const stair of structureBlocks(plan).filter(
        (block) => block.block_type === "STONE_STAIRS" && block.position[1] === site.floor_y + 1,
      )) {
        const [x, y, z] = stair.position;
        const [dx, dz] = blockFacingStep(stair.facing!);
        // Two tiles of open courtyard before the foot
        expect(solidAt(x + dx, y, z + dz)).toBeFalse();
        expect(solidAt(x + 2 * dx, y, z + 2 * dz)).toBeFalse();
      }
      for (const top of tops) {
        const [x, y, z] = top.position;
        const [dx, dz] = blockFacingStep(top.facing!);
        // Past the top step: a wall right there, or at least two open tiles
        const next = solidAt(x - dx, site.floor_y + 1, z - dz);
        const after = solidAt(x - 2 * dx, site.floor_y + 1, z - 2 * dz);
        expect(next || !after).toBeTrue();
        expect(y).toBe(site.floor_y + W);
      }
      for (const top of tops) {
        const [x, , z] = top.position;
        const beside = [
          [x + 1, z],
          [x - 1, z],
          [x, z + 1],
          [x, z - 1],
        ].some(([nx, nz]) => walkCells.has(`${nx},${nz}`));
        expect(beside).toBeTrue();
        expect(cells.has(blockCellKey(x, top.position[1] + 1, z))).toBeFalse();
      }
    }
  });
});

describe("the courtyard", () => {
  test("is grass but for a cobbled path from the gate to the keep's door", () => {
    for (const plan of PLANS) {
      const { site, layout, toCell } = layoutOf(plan);
      const cells = blockMap(structureBlocks(plan));
      let grass = 0;
      let floor = 0;
      for (const [col, row] of rectTiles(layout.castle)) {
        if (castleZoneAt(layout, col, row) !== "courtyard") continue;
        const [x, z] = toCell(col, row);
        const block = cells.get(blockCellKey(x, site.floor_y, z));
        if (!block || MASONRY.has(block.block_type)) continue; // a tower's jut
        floor++;
        if (block.block_type === "GRASS_BLOCK") grass++;
      }
      expect(grass / floor).toBeGreaterThan(0.8);
      // The path: from inside the gate up to the keep's door, along the gate's column
      for (let row = layout.keep.row + layout.keep.depth; row < layout.interior.row + layout.interior.depth; row++) {
        const [x, z] = toCell(layout.gate_col, row);
        expect(["COBBLESTONE", "GRAVEL"]).toContain(cells.get(blockCellKey(x, site.floor_y, z))?.block_type as string);
      }
    }
  });
});
