// VillageCharacter.test.ts
//
// What gives a village its character: the fountain for the square, the
// market stall, the windmill, the chapel, the apiary and the gazebo —
// their windows looking out and their chairs drawn up to tables whichever
// way they are turned, the fountain playing in its pool, the windmill's
// sails clear of its wall, the chapel's pews facing the altar (those two in
// VillageLandmarks.test.ts), the hives among their flowers. Walking into
// them is PrefabWalkways.test.ts'.

import { describe, expect, it } from "bun:test";
import { blockCellKey, type WorldBlockDefinition } from "@/Blocks/Block";
import { isFlowerBlockType, type BlockType } from "@/Blocks";
import { blockFacingStep, type BlockFacing } from "@/Blocks/block-facing";
import { BEE_HIVE_FLOWER_RADIUS, BEE_HIVE_FLOWER_VERTICAL_RADIUS } from "@/Farming/farm-blocks/bee-hive";
import { getPrefabDefinition, type PrefabId } from "@/Prefabs";
import { APIARY_HIVE_GROWTH_STAGE } from "./prefabs/apiary-model";

const ANCHOR: [number, number, number] = [40, 6, -25];
const [ax, ay, az] = ANCHOR;
const ROTATIONS = [0, 1, 2, 3] as const;

function placed(prefab_id: PrefabId, rotation: 0 | 1 | 2 | 3 = 0): WorldBlockDefinition[] {
  return getPrefabDefinition(prefab_id).place({ anchor: ANCHOR, rotation, seed: 3 }).blocks;
}

/** The block type at an offset from the anchor. */
function lookup(blocks: readonly WorldBlockDefinition[]) {
  const byCell = new Map(blocks.map((block) => [blockCellKey(...block.position), block]));
  return (dx: number, dy: number, dz: number): BlockType | undefined =>
    byCell.get(blockCellKey(ax + dx, ay + dy, az + dz))?.block_type;
}

/** The cell a block's front looks into, as an offset from the anchor. */
function inFrontOf(block: WorldBlockDefinition): [number, number, number] {
  const [fx, fz] = blockFacingStep(block.facing!);
  return [block.position[0] + fx - ax, block.position[1] - ay, block.position[2] + fz - az];
}

function ofType(blocks: readonly WorldBlockDefinition[], block_type: BlockType): WorldBlockDefinition[] {
  return blocks.filter((block) => block.block_type === block_type);
}

describe("the new village prefabs", () => {
  it.each(["windmill", "chapel"] as const)("%s: every window is glazed and looks out, at every turn", (prefab_id) => {
    for (const rotation of ROTATIONS) {
      const blocks = placed(prefab_id, rotation);
      const blockAt = lookup(blocks);
      const windows = ofType(blocks, "GLASS_WINDOW");
      expect(windows.length).toBeGreaterThanOrEqual(3);
      for (const window of windows) {
        expect(blockAt(...inFrontOf(window))).toBeUndefined();
      }
    }
  });

  it("gazebo: every chair is drawn up to the table, at every turn", () => {
    for (const rotation of ROTATIONS) {
      const blocks = placed("gazebo", rotation);
      const blockAt = lookup(blocks);
      const chairs = ofType(blocks, "OAK_CHAIR");
      expect(chairs).toHaveLength(4);
      for (const chair of chairs) {
        expect(blockAt(...inFrontOf(chair))).toBe("OAK_TABLE");
      }
    }
  });

  it("every one is lit at night", () => {
    for (const prefab_id of ["village_fountain", "market_stall", "windmill", "chapel", "apiary", "gazebo"] as const) {
      expect(ofType(placed(prefab_id), "LANTERN").length).toBeGreaterThan(0);
    }
  });
});

describe("the village fountain", () => {
  it("plays a water fountain on a pedestal in the middle of its pool, its jet a block over the water", () => {
    const blocks = placed("village_fountain");
    const blockAt = lookup(blocks);
    expect(ofType(blocks, "FOUNTAIN")).toHaveLength(1);
    expect(blockAt(0, 2, 0)).toBe("FOUNTAIN");
    expect(blockAt(0, 1, 0)).toBe("STONE_BRICKS");
    expect(blockAt(0, 0, 0)).toBe("STONE_BRICKS");
    // Still water all round the pedestal
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 1], [-2, -1], [1, -2]] as const) {
      expect(blockAt(dx, 0, dz)).toBe("STILL_WATER");
    }
  });

  it("rings its pool with seats facing out, whichever way it is turned", () => {
    for (const rotation of ROTATIONS) {
      const blocks = placed("village_fountain", rotation);
      const blockAt = lookup(blocks);
      const seats = ofType(blocks, "STONE_STAIRS");
      expect(seats).toHaveLength(16);
      for (const seat of seats) {
        // Its front looks away from the pool, its back to the water
        const [fx, fy, fz] = inFrontOf(seat);
        expect(blockAt(fx, fy, fz)).not.toBe("STILL_WATER");
        expect(Math.hypot(fx, fz)).toBeGreaterThan(Math.hypot(seat.position[0] - ax, seat.position[2] - az));
      }
    }
  });
});

describe("the market stall", () => {
  it("is shaded by an awning striped in cherry and birch, with its wares out on the counter", () => {
    const blocks = placed("market_stall");
    const blockAt = lookup(blocks);
    for (let dz = -1; dz <= 2; dz++) {
      const stripes = [-2, -1, 0, 1, 2].map((dx) => blockAt(dx, 3, dz));
      expect(stripes).toEqual(["CHERRY_PLANKS", "BIRCH_PLANKS", "CHERRY_PLANKS", "BIRCH_PLANKS", "CHERRY_PLANKS"]);
    }
    expect(ofType(blocks, "PUMPKIN").length).toBeGreaterThanOrEqual(3);
    expect(ofType(blocks, "BARREL").length).toBeGreaterThanOrEqual(4);
    expect(ofType(blocks, "CHEST")).toHaveLength(1);
  });
});

describe("the apiary", () => {
  it("stands its hives on stumps among flowers enough to fill them faster", () => {
    const blocks = placed("apiary");
    const blockAt = lookup(blocks);
    const hives = ofType(blocks, "BEE_HIVE");
    expect(hives).toHaveLength(3);
    for (const hive of hives) {
      const [x, y, z] = hive.position;
      expect(hive.growth_stage).toBe(APIARY_HIVE_GROWTH_STAGE);
      expect(blockAt(x - ax, y - ay - 1, z - az)).toBe("WOOD_LOG");
      const flowers = blocks.filter(
        (block) =>
          isFlowerBlockType(block.block_type) &&
          Math.max(Math.abs(block.position[0] - x), Math.abs(block.position[2] - z)) <= BEE_HIVE_FLOWER_RADIUS &&
          Math.abs(block.position[1] - y) <= BEE_HIVE_FLOWER_VERTICAL_RADIUS,
      );
      expect(flowers.length).toBeGreaterThanOrEqual(15);
    }
  });

  it("is fenced all round but for its gate", () => {
    const blockAt = lookup(placed("apiary"));
    expect(blockAt(0, 0, 3)).toBeUndefined();
    for (const [dx, dz] of [[-3, -3], [3, 3], [-1, 3], [1, 3], [-3, 0], [3, 0], [0, -3]] as const) {
      expect(blockAt(dx, 0, dz)).toBe("OAK_FENCE");
    }
  });
});
