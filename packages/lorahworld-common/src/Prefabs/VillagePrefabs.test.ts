import { describe, expect, it } from "bun:test";
import { blockCellKey, type WorldBlockDefinition } from "@/Blocks/Block";
import { getBlockTypeDefinition, type BlockType } from "@/Blocks/BlockType";
import { getBlockGrowthStageCount } from "@/Blocks/BlockType";
import { getPrefabDefinition, type PrefabId } from "@/Prefabs";

const ANCHOR: [number, number, number] = [-30, 12, 70];
const [ax, ay, az] = ANCHOR;

function placed(prefab_id: PrefabId, rotation: 0 | 1 | 2 | 3 = 0, groundCellY?: (x: number, z: number) => number) {
  return getPrefabDefinition(prefab_id).place({
    anchor: ANCHOR,
    rotation,
    seed: 7,
    ...(groundCellY ? { groundCellY } : {}),
  });
}

/** The block at an offset from the anchor. */
function lookup(blocks: readonly WorldBlockDefinition[]) {
  const byCell = new Map(blocks.map((block) => [blockCellKey(...block.position), block]));
  return (dx: number, dy: number, dz: number): BlockType | undefined =>
    byCell.get(blockCellKey(ax + dx, ay + dy, az + dz))?.block_type;
}

describe("the water well", () => {
  const blockAt = lookup(placed("water_well").blocks);

  it("holds still water in its shaft, a block below its rim", () => {
    for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      expect(blockAt(dx, 0, dz)).toBe("STILL_WATER");
      expect(blockAt(dx, 1, dz)).toBeUndefined();
    }
    expect(blockAt(0, 1, -2)).toBe("COBBLESTONE");
    expect(blockAt(-2, 1, 1)).toBe("COBBLESTONE");
  });

  it("is roofed over its shaft, on posts either side with the windlass between", () => {
    for (const dx of [-2, 2]) {
      for (let dy = 1; dy <= 5; dy++) {
        expect(blockAt(dx, dy, 0)).toBe("WOOD_LOG");
      }
    }
    expect(blockAt(0, 3, 0)).toBe("WOOD_LOG");
    expect(blockAt(0, 6, 0)).toBe("STONE_BRICKS");
  });

  it("lays no foundation under its water", () => {
    const deep = placed("water_well", 0, () => ay - 3).blocks;
    const below = deep.filter((block) => block.position[1] < ay);
    expect(below.length).toBeGreaterThan(0);
    expect(below.some((block) => block.position[0] === ax && block.position[2] === az)).toBeFalse();
  });
});

describe("the animal pen", () => {
  const blocks = placed("animal_pen").blocks;
  const blockAt = lookup(blocks);

  it("is fenced all round, with no gap an animal could walk out of", () => {
    for (let dx = -5; dx <= 5; dx++) {
      expect(blockAt(dx, 0, -4)).toBe("OAK_FENCE");
      expect(blockAt(dx, 0, 4)).toBe("OAK_FENCE");
    }
    for (let dz = -4; dz <= 4; dz++) {
      expect(blockAt(-5, 0, dz)).toBe("OAK_FENCE");
      expect(blockAt(5, 0, dz)).toBe("OAK_FENCE");
    }
  });

  it("has a trough of water and a shelter tall enough to stand under", () => {
    expect(blocks.filter((block) => block.block_type === "STILL_WATER")).toHaveLength(2);
    for (let dy = 0; dy <= 2; dy++) {
      expect(blockAt(3, dy, -2)).toBeUndefined();
    }
    expect(getBlockTypeDefinition(blockAt(3, 3, -2)!).solid).toBeTrue();
  });
});

describe("the wheat field", () => {
  const blocks = placed("wheat_field").blocks;

  it("is sown with ripe wheat round a scarecrow", () => {
    const wheat = blocks.filter((block) => block.block_type === "WHEAT");
    expect(wheat.length).toBe(9 * 6);
    const ripe = (getBlockGrowthStageCount("WHEAT") ?? 0) - 1;
    expect(wheat.every((block) => block.growth_stage === ripe)).toBeTrue();
    expect(lookup(blocks)(0, 2, 0)).toBe("PUMPKIN");
  });

  it("keeps its wheat ripe whichever way it is turned", () => {
    const turned = placed("wheat_field", 1).blocks.filter((block) => block.block_type === "WHEAT");
    expect(turned.every((block) => block.growth_stage === getBlockGrowthStageCount("WHEAT")! - 1)).toBeTrue();
  });
});

describe("the houses", () => {
  it("the stone house has a hearth under its chimney and two floors", () => {
    const blockAt = lookup(placed("stone_house").blocks);
    expect(blockAt(-4, 1, 0)).toBe("CAMPFIRE");
    expect(blockAt(-5, 14, 0)).toBe("COBBLESTONE");
    expect(blockAt(0, 0, 0)).toBe("OAK_PLANKS");
    expect(blockAt(0, 4, 0)).toBe("OAK_PLANKS");
  });

  it("the log cabin is walled in logs, with its woodpile under the eaves", () => {
    const blocks = placed("log_cabin").blocks;
    const blockAt = lookup(blocks);
    expect(blockAt(-2, 1, -3)).toBe("WOOD_LOG");
    expect(blockAt(3, 0, 0)).toBe("WOOD_LOG");
    expect(blocks.some((block) => block.block_type === "CHEST")).toBeTrue();
  });

  it("the barn's great doors are three blocks wide and three high", () => {
    const blockAt = lookup(placed("barn").blocks);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = 1; dy <= 3; dy++) {
        expect(blockAt(dx, dy, 5)).toBeUndefined();
      }
      expect(blockAt(dx, 4, 5)).toBe("WOOD_LOG");
    }
  });
});
