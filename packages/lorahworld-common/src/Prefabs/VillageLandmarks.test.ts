// VillageLandmarks.test.ts
//
// The village's tall landmarks: the windmill — its sails turning about a
// hub high on its front like a pinwheel, clear of its wall and of the head
// of anyone on its step — and the chapel — its pews facing the altar
// whichever way it is turned, its aisle clear, its belfry's lantern. Their
// windows looking out is VillageCharacter.test.ts', walking into them
// PrefabWalkways.test.ts'.

import { describe, expect, it } from "bun:test";
import { blockCellKey, type WorldBlockDefinition } from "@/Blocks/Block";
import { getBlockTypeDefinition, type BlockType } from "@/Blocks";
import { blockFacingStep, type BlockFacing } from "@/Blocks/block-facing";
import { getPrefabDefinition, type PrefabId } from "@/Prefabs";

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

describe("the windmill", () => {
  /** The sails: every block of the plane two blocks before the tower's front. */
  const sails = (blocks: readonly WorldBlockDefinition[]) => blocks.filter((block) => block.position[2] - az === 4);

  it("turns four lattice arms with their cloth about a hub high on its front, like a pinwheel", () => {
    const blocks = placed("windmill");
    const blockAt = lookup(blocks);
    expect(blockAt(0, 9, 4)).toBe("WOOD_LOG");
    expect(blockAt(0, 9, 3)).toBe("WOOD_LOG");
    for (let reach = 1; reach <= 4; reach++) {
      expect(blockAt(0, 9 + reach, 4)).toBe("OAK_FENCE");
      expect(blockAt(0, 9 - reach, 4)).toBe("OAK_FENCE");
      expect(blockAt(reach, 9, 4)).toBe("OAK_FENCE");
      expect(blockAt(-reach, 9, 4)).toBe("OAK_FENCE");
    }
    // Each arm's cloth on the same side of it, going round
    for (let reach = 2; reach <= 4; reach++) {
      expect(blockAt(1, 9 + reach, 4)).toBe("TIMBER_FRAME");
      expect(blockAt(reach, 8, 4)).toBe("TIMBER_FRAME");
      expect(blockAt(-1, 9 - reach, 4)).toBe("TIMBER_FRAME");
      expect(blockAt(-reach, 10, 4)).toBe("TIMBER_FRAME");
    }
  });

  it("keeps its sails a block clear of the wall, and high over the step before the door", () => {
    const blocks = placed("windmill");
    const blockAt = lookup(blocks);
    for (const sail of sails(blocks)) {
      const [x, y] = sail.position;
      expect(y - ay).toBeGreaterThanOrEqual(5);
      // Nothing between the sails and the wall but the axle
      if (x !== ax || y - ay !== 9) {
        expect(blockAt(x - ax, y - ay, 3)).toBeUndefined();
      }
    }
    expect(blockAt(0, 0, 3)).toBe("STONE_STAIRS");
    for (let up = 1; up <= 4; up++) {
      expect(blockAt(0, up, 3)).toBeUndefined();
      expect(blockAt(0, up, 2)).toBe(up <= 3 ? undefined : "TIMBER_FRAME");
    }
  });

  it("stands taller than anything else in the village, under a thatched cap", () => {
    const blocks = placed("windmill");
    const top: number = Math.max(...blocks.map((block) => block.position[1] - ay));
    expect(top).toBeGreaterThanOrEqual(13);
    expect(lookup(blocks)(0, 13, 0)).toBe("THATCH");
  });
});

describe("the chapel", () => {
  it("turns its pews to the altar, whichever way it is turned", () => {
    for (const rotation of ROTATIONS) {
      const blocks = placed("chapel", rotation);
      const pews = ofType(blocks, "OAK_STAIRS");
      expect(pews).toHaveLength(12);
      // The altar end is where the window behind the altar looks out
      const [altar_window] = blocks.filter(
        (block) => block.block_type === "GLASS_WINDOW" && block.position[1] - ay === 2 && block.facing !== undefined,
      ).filter((block) => blocks.some((other) => other.block_type === "LANTERN" && other.position[1] - ay === 2 &&
        Math.abs(other.position[0] - block.position[0]) + Math.abs(other.position[2] - block.position[2]) === 1));
      expect(altar_window).toBeDefined();
      for (const pew of pews) {
        expect(pew.facing).toBe(altar_window!.facing as BlockFacing);
      }
    }
  });

  it("keeps the aisle clear from the door to the altar, under a belfry with a lantern for a bell", () => {
    const blocks = placed("chapel");
    const blockAt = lookup(blocks);
    for (let dz = -3; dz <= 5; dz++) {
      for (let up = 1; up <= 3; up++) {
        const block_type = blockAt(0, up, dz);
        expect(block_type === undefined || !getBlockTypeDefinition(block_type).solid).toBeTrue();
      }
    }
    expect(blockAt(0, 1, -4)).toBe("STONE_BRICKS");
    expect(blockAt(0, 2, -4)).toBe("LANTERN");
    expect(blockAt(0, 9, 4)).toBe("LANTERN");
    expect(blockAt(0, 13, 4)).toBe("OAK_FENCE");
  });
});
