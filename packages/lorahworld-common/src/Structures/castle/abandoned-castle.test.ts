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

const CHUNK_SIZE = 10;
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

  test("every solid block stands on something solid or on the ground", () => {
    for (const plan of PLANS) {
      const blocks = structureBlocks(plan);
      const cells = blockMap(blocks);
      const site = plan.site!;
      for (const block of blocks) {
        const [x, y, z] = block.position;
        const below = cells.get(blockCellKey(x, y - 1, z));
        const on_ground: boolean = y === castleSiteGroundCellY(site, x, z);
        expect(on_ground || (below !== undefined && getBlockTypeDefinition(below.block_type).solid)).toBeTrue();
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

describe("the wall walk", () => {
  test("a flight of stairs climbs the inside of the curtain wall to its walk", () => {
    let flights = 0;
    for (const plan of PLANS) {
      const site = plan.site!;
      const stairs = structureBlocks(plan).filter(
        (block) => block.block_type === "STONE_STAIRS" && block.position[1] > site.floor_y,
      );
      if (stairs.length === 0) continue;
      flights++;
      const heights = stairs.map((stair) => stair.position[1] - site.floor_y).sort((a, b) => a - b);
      expect(heights).toEqual(
        Array.from({ length: ABANDONED_CASTLE.castle.wall_height }, (_, step) => step + 1),
      );
    }
    expect(flights).toBeGreaterThan(PLANS.length / 2);
  });
});
