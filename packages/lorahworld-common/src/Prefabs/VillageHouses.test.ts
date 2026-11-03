// VillageHouses.test.ts
//
// The houses of thatch, plaster and brick: the thatched cottage, the brick
// house and the tavern — their windows glazed and looking out and their
// chairs drawn up to tables whichever way they are turned, their hearths
// and chimneys, and what each is built of. Walking into them is
// PrefabWalkways.test.ts'.

import { describe, expect, it } from "bun:test";
import { blockCellKey, type WorldBlockDefinition } from "@/Blocks/Block";
import { getBlockContainerCapacity, type BlockType } from "@/Blocks/BlockType";
import { blockFacingStep, type BlockFacing } from "@/Blocks/block-facing";
import { getPrefabDefinition, type PrefabId } from "@/Prefabs";

const ANCHOR: [number, number, number] = [-30, 12, 70];
const [ax, ay, az] = ANCHOR;

function placed(prefab_id: PrefabId, rotation: 0 | 1 | 2 | 3 = 0) {
  return getPrefabDefinition(prefab_id).place({ anchor: ANCHOR, rotation, seed: 7 });
}

/** The block at an offset from the anchor, and its facing. */
function lookup(blocks: readonly WorldBlockDefinition[]) {
  const byCell = new Map(blocks.map((block) => [blockCellKey(...block.position), block]));
  const at = (dx: number, dy: number, dz: number) => byCell.get(blockCellKey(ax + dx, ay + dy, az + dz));
  return {
    blockAt: (dx: number, dy: number, dz: number): BlockType | undefined => at(dx, dy, dz)?.block_type,
    facingAt: (dx: number, dy: number, dz: number): BlockFacing | undefined => at(dx, dy, dz)?.facing,
  };
}

/** The cell a block's front looks into, as an offset from the anchor. */
function inFrontOf(block: WorldBlockDefinition): [number, number, number] {
  const [fx, fz] = blockFacingStep(block.facing!);
  return [block.position[0] + fx - ax, block.position[1] - ay, block.position[2] + fz - az];
}

const NEW_HOUSES = ["thatched_cottage", "brick_house", "tavern"] as const satisfies readonly PrefabId[];

describe("the houses of thatch, plaster and brick", () => {
  it.each(NEW_HOUSES)("%s: every window is glazed and looks out, at every turn", (prefab_id) => {
    for (const rotation of [0, 1, 2, 3] as const) {
      const blocks = placed(prefab_id, rotation).blocks;
      const { blockAt } = lookup(blocks);
      const windows = blocks.filter((block) => block.block_type === "GLASS_WINDOW");
      expect(windows.length).toBeGreaterThanOrEqual(6);
      for (const window of windows) {
        expect(blockAt(...inFrontOf(window))).toBeUndefined();
      }
    }
  });

  it.each(NEW_HOUSES)("%s: every chair is drawn up to a table, at every turn", (prefab_id) => {
    for (const rotation of [0, 1, 2, 3] as const) {
      const blocks = placed(prefab_id, rotation).blocks;
      const { blockAt } = lookup(blocks);
      const chairs = blocks.filter((block) => block.block_type === "OAK_CHAIR");
      expect(chairs.length).toBeGreaterThanOrEqual(3);
      for (const chair of chairs) {
        expect(blockAt(...inFrontOf(chair))).toBe("OAK_TABLE");
      }
    }
  });

  it.each(NEW_HOUSES)("%s: a hearth under a clay brick chimney that rises past the ridge", (prefab_id) => {
    const blocks = placed(prefab_id).blocks;
    expect(blocks.some((block) => block.block_type === "CAMPFIRE")).toBeTrue();
    const chimney = blocks.filter((block) => block.block_type === "CLAY_BRICKS");
    const roof = blocks.filter((block) => block.block_type !== "CLAY_BRICKS");
    expect(Math.max(...chimney.map((block) => block.position[1]))).toBeGreaterThan(
      Math.max(...roof.map((block) => block.position[1])),
    );
  });

  it.each(NEW_HOUSES)("%s: barrels to store things in", (prefab_id) => {
    const barrels = placed(prefab_id).blocks.filter((block) => block.block_type === "BARREL");
    expect(barrels.length).toBeGreaterThanOrEqual(2);
    expect(barrels.every((block) => block.contents?.length === getBlockContainerCapacity("BARREL"))).toBeTrue();
  });
});

describe("the thatched cottage", () => {
  const blocks = placed("thatched_cottage").blocks;
  const { blockAt, facingAt } = lookup(blocks);

  it("is thatched, front and back, up to a thatch ridge", () => {
    for (let dx = -4; dx <= 4; dx++) {
      expect(blockAt(dx, 4, -4)).toBe("THATCH_STAIRS");
      expect(facingAt(dx, 4, -4)).toBe("north");
      expect(blockAt(dx, 4, 4)).toBe("THATCH_STAIRS");
      expect(facingAt(dx, 4, 4)).toBe("south");
      expect(blockAt(dx, 7, 0)).toBe("THATCH");
    }
  });

  it("is whitewashed between its timbers, on oak corner posts", () => {
    expect(blockAt(-1, 2, -3)).toBe("PLASTER");
    expect(blockAt(-1, 1, -3)).toBe("TIMBER_FRAME");
    expect(blockAt(-4, 2, -3)).toBe("WOOD_LOG");
    expect(blockAt(4, 1, 3)).toBe("WOOD_LOG");
  });

  it("has its door up a step, a pair of glazed windows either side", () => {
    for (let dy = 1; dy <= 3; dy++) {
      expect(blockAt(0, dy, 3)).toBeUndefined();
    }
    expect(blockAt(0, 0, 4)).toBe("STONE_STAIRS");
    for (const dx of [-3, -2, 2, 3]) {
      expect(blockAt(dx, 2, 3)).toBe("GLASS_WINDOW");
      expect(facingAt(dx, 2, 3)).toBe("south");
    }
  });

  it("keeps its hearth in the east gable, an oak table and four chairs in the west end", () => {
    expect(blockAt(4, 1, 0)).toBe("CAMPFIRE");
    expect(blockAt(5, 9, 0)).toBe("CLAY_BRICKS");
    expect(blockAt(-2, 1, -1)).toBe("OAK_TABLE");
    expect(blocks.filter((block) => block.block_type === "OAK_CHAIR")).toHaveLength(4);
  });
});

describe("the brick house", () => {
  const blocks = placed("brick_house").blocks;
  const { blockAt, facingAt } = lookup(blocks);

  it("is red brick with stone quoins, a string course between its floors", () => {
    expect(blockAt(-4, 1, -4)).toBe("STONE_BRICKS");
    expect(blockAt(-3, 1, -4)).toBe("CLAY_BRICKS");
    expect(blockAt(4, 6, 4)).toBe("STONE_BRICKS");
    expect(blockAt(0, 4, -4)).toBe("STONE_BRICKS");
  });

  it("has two pine floors, joined by a flight of oak stairs up the west wall", () => {
    expect(blockAt(0, 0, 0)).toBe("PINE_PLANKS");
    expect(blockAt(1, 4, 0)).toBe("PINE_PLANKS");
    for (const dx of [-3, -2]) {
      for (let step = 0; step < 4; step++) {
        expect(blockAt(dx, 1 + step, 1 - step)).toBe("OAK_STAIRS");
        expect(facingAt(dx, 1 + step, 1 - step)).toBe("south");
      }
    }
  });

  it("is open over its flight upstairs, railed off with fences", () => {
    for (const dx of [-3, -2]) {
      for (let dz = -1; dz <= 2; dz++) {
        expect(blockAt(dx, 4, dz)).toBeUndefined();
      }
    }
    for (let dz = -1; dz <= 3; dz++) {
      expect(blockAt(-1, 5, dz)).toBe("OAK_FENCE");
    }
  });

  it("is glazed on both floors, three windows over its door", () => {
    for (const dx of [-2, 0, 2]) {
      expect(blockAt(dx, 6, 4)).toBe("GLASS_WINDOW");
    }
    expect(blockAt(-2, 2, 4)).toBe("GLASS_WINDOW");
    expect(blockAt(-4, 2, -2)).toBe("GLASS_WINDOW");
    expect(facingAt(-4, 2, -2)).toBe("west");
  });

  it("keeps its hearth in the north wall, a study upstairs", () => {
    expect(blockAt(0, 1, -4)).toBe("CAMPFIRE");
    expect(blockAt(0, 14, -5)).toBe("CLAY_BRICKS");
    expect(blockAt(0, 12, 0)).toBe("STONE_BRICKS");
    expect(blockAt(2, 5, -3)).toBe("BOOKSHELF");
    expect(blockAt(3, 5, 3)).toBe("CHEST");
  });
});

describe("the tavern", () => {
  const blocks = placed("tavern").blocks;
  const { blockAt } = lookup(blocks);

  it("is the village's biggest house", () => {
    const footprint = (prefab_id: PrefabId): number => {
      const { min, max } = placed(prefab_id).bounds;
      return (max[0] - min[0] + 1) * (max[2] - min[2] + 1);
    };
    for (const prefab_id of ["cottage", "stone_house", "barn", "thatched_cottage", "brick_house"] as const) {
      expect(footprint("tavern")).toBeGreaterThan(footprint(prefab_id));
    }
  });

  it("has a bar of barrels down its east side, and the chest behind it", () => {
    for (let dz = -1; dz <= 2; dz++) {
      expect(blockAt(3, 1, dz)).toBe("BARREL");
      expect(blockAt(4, 1, dz)).toBeUndefined();
    }
    expect(blockAt(5, 1, 0)).toBe("CHEST");
    expect(blockAt(5, 2, -1)).toBe("BARREL");
  });

  it("seats its guests at long tables, under a thatch, by a big hearth", () => {
    expect(blocks.filter((block) => block.block_type === "OAK_TABLE")).toHaveLength(5);
    expect(blocks.filter((block) => block.block_type === "OAK_CHAIR").length).toBeGreaterThanOrEqual(15);
    expect(blockAt(-6, 1, 0)).toBe("CAMPFIRE");
    expect(blockAt(0, 9, 0)).toBe("THATCH");
    expect(blockAt(-7, 11, 0)).toBe("CLAY_BRICKS");
  });

  it("has a hall four blocks high under its beam", () => {
    for (let dy = 1; dy <= 4; dy++) {
      expect(blockAt(0, dy, 0)).toBeUndefined();
    }
    expect(blockAt(-6, 4, -4)).toBe("WOOD_LOG");
  });
});
