import { describe, expect, it } from "bun:test";
import { z } from "zod";
import {
  blockCellKey,
  createWorldBlockDefinitionSchema,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import {
  MAX_PREFAB_FOUNDATION_DEPTH,
  PREFABS,
  PREFAB_ROTATIONS,
  getPrefabDefinition,
  listPrefabDefinitions,
  normalizePrefabRotation,
  parseVoxelModel,
  prefabIds,
  rotatePrefabOffset,
  type IPrefabPlacementContext,
} from "@/Prefabs";

const blockSchema = createWorldBlockDefinitionSchema(z);
const ANCHOR: [number, number, number] = [100, 20, -40];

function at(rotation: number, extra: Partial<IPrefabPlacementContext> = {}): IPrefabPlacementContext {
  return { anchor: ANCHOR, rotation: normalizePrefabRotation(rotation), seed: 1234, ...extra };
}

function byCell(blocks: readonly WorldBlockDefinition[]): Map<string, WorldBlockDefinition> {
  return new Map(blocks.map((block) => [blockCellKey(...block.position), block]));
}

describe("the prefab registry", () => {
  it("defines every id once, under its own id", () => {
    expect(Object.keys(PREFABS).sort()).toEqual([...prefabIds].sort());
    for (const prefab of listPrefabDefinitions()) {
      expect(getPrefabDefinition(prefab.prefab_id)).toBe(prefab);
      expect(prefab.display_name.length).toBeGreaterThan(0);
      expect(prefab.description.length).toBeGreaterThan(0);
    }
  });

  for (const prefab_id of prefabIds) {
    it(`${prefab_id}: places valid blocks, one per cell, inside its bounds at every rotation`, () => {
      const prefab = getPrefabDefinition(prefab_id);
      for (const rotation of PREFAB_ROTATIONS) {
        const placement = prefab.place(at(rotation));
        expect(placement.blocks.length).toBeGreaterThan(0);
        expect(placement.bounds).toEqual(prefab.bounds(at(rotation)));
        expect(byCell(placement.blocks).size).toBe(placement.blocks.length);
        const { min, max } = placement.bounds;
        expect(min[1]).toBe(ANCHOR[1]);
        for (const block of placement.blocks) {
          expect(blockSchema.safeParse(block).success).toBeTrue();
          const [x, y, z] = block.position;
          expect(x >= min[0] && x <= max[0] && z >= min[2] && z <= max[2]).toBeTrue();
          expect(y >= min[1] && y <= max[1]).toBeTrue();
        }
      }
    });

    it(`${prefab_id}: builds the same blocks every time`, () => {
      const prefab = getPrefabDefinition(prefab_id);
      expect(prefab.place(at(1))).toEqual(prefab.place(at(1)));
    });
  }
});

describe("turning a prefab", () => {
  it("turns offsets clockwise seen from above, north to east", () => {
    expect(rotatePrefabOffset(0, -1, 1)).toEqual([1, 0]);
    expect(rotatePrefabOffset(1, 0, 1)).toEqual([0, 1]);
    expect(rotatePrefabOffset(2, 3, 2)).toEqual([-2, -3]);
    expect(rotatePrefabOffset(2, 3, 4)).toEqual([2, 3]);
    expect(rotatePrefabOffset(2, 3, -1)).toEqual(rotatePrefabOffset(2, 3, 3));
    expect(normalizePrefabRotation(5)).toBe(1);
  });

  it("turns the cottage's blocks and their facings with it", () => {
    const cottage = getPrefabDefinition("cottage");
    const south = cottage.place(at(0)).blocks;
    const west = cottage.place(at(1)).blocks;
    expect(west.length).toBe(south.length);
    // The step before the door: south of the anchor facing south, then
    // west of it facing west
    const step = (blocks: readonly WorldBlockDefinition[]) =>
      blocks.find((block) => block.block_type === "STONE_STAIRS" && block.position[1] === ANCHOR[1]);
    expect(step(south)).toMatchObject({ position: [ANCHOR[0], ANCHOR[1], ANCHOR[2] + 5], facing: "south" });
    expect(step(west)).toMatchObject({ position: [ANCHOR[0] - 5, ANCHOR[1], ANCHOR[2]], facing: "west" });
  });
});

describe("the cottage", () => {
  const blocks = byCell(getPrefabDefinition("cottage").place(at(0)).blocks);
  const [ax, ay, az] = ANCHOR;
  const blockAt = (dx: number, dy: number, dz: number) => blocks.get(blockCellKey(ax + dx, ay + dy, az + dz));

  it("has a doorway three blocks tall in its south wall — as tall as a player — up its step", () => {
    expect(blockAt(0, 1, 4)).toBeUndefined();
    expect(blockAt(0, 2, 4)).toBeUndefined();
    expect(blockAt(0, 3, 4)).toBeUndefined();
    expect(blockAt(0, 4, 4)?.block_type).toBe("OAK_PLANKS");
    expect(blockAt(0, 0, 4)?.block_type).toBe("COBBLESTONE");
  });

  it("has a hearth against its north wall, its chimney rising over the ridge", () => {
    expect(blockAt(0, 1, -4)?.block_type).toBe("CAMPFIRE");
    const ridge = Math.max(...[...blocks.values()].filter((b) => b.block_type === "STONE_BRICKS").map((b) => b.position[1]));
    const chimney = [...blocks.values()].filter((b) => b.position[0] === ax && b.position[2] === az - 5);
    expect(Math.max(...chimney.map((b) => b.position[1]))).toBeGreaterThan(ridge);
  });

  it("is roofed over every floor column, with standing room under the roof", () => {
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -3; dz <= 3; dz++) {
        expect(blockAt(dx, 0, dz)?.block_type).toBe("OAK_PLANKS");
        const above = [...blocks.values()].filter(
          (b) => b.position[0] === ax + dx && b.position[2] === az + dz && b.position[1] > ay + 3,
        );
        expect(above.some((b) => getBlockTypeDefinition(b.block_type).solid)).toBeTrue();
        // Nothing solid at head height but the furniture along the north wall
        if (dz > -3) {
          expect(blockAt(dx, 2, dz)).toBeUndefined();
        }
      }
    }
  });

  it("keeps its chest, facing into the room", () => {
    expect(blockAt(-2, 1, -3)).toMatchObject({ block_type: "CHEST", facing: "south" });
  });

  it("is a cosy home: lanterns by the step, pots on the front sills, bookshelves by the hearth, a woven rug", () => {
    // The step is at (0, 0, 5): a lantern either side of it
    expect(blockAt(-1, 0, 5)?.block_type).toBe("LANTERN");
    expect(blockAt(1, 0, 5)?.block_type).toBe("LANTERN");
    // The front windows either side of the door, a pot on each sill
    expect(blockAt(-2, 2, 4)?.block_type).toBe("FLOWER_POT");
    expect(blockAt(2, 2, 4)?.block_type).toBe("FLOWER_POT");
    expect(blockAt(-1, 1, -3)?.block_type).toBe("BOOKSHELF");
    expect(blockAt(1, 1, -3)?.block_type).toBe("BOOKSHELF");
    const types = new Set([...blocks.values()].map((block) => block.block_type));
    expect(types.has("WOVEN_RUG")).toBeTrue();
    expect(types.has("ROYAL_CARPET")).toBeFalse();
  });

  it("stands on a cobblestone foundation where the ground falls away, but no deeper than it may", () => {
    const deep = getPrefabDefinition("cottage").place(at(0, { groundCellY: () => ay - 100 })).blocks;
    const shallow = getPrefabDefinition("cottage").place(at(0, { groundCellY: (x) => (x < ax ? ay - 2 : ay) })).blocks;
    const below = (list: readonly WorldBlockDefinition[]) => list.filter((b) => b.position[1] < ay);
    expect(below(deep).every((b) => b.block_type === "COBBLESTONE")).toBeTrue();
    expect(Math.min(...below(deep).map((b) => b.position[1]))).toBe(ay - MAX_PREFAB_FOUNDATION_DEPTH);
    // Not under the flowers by the step
    expect(below(deep).some((b) => b.position[2] === az + 5 && b.position[0] !== ax)).toBeFalse();
    expect(below(shallow).every((b) => b.position[0] < ax && b.position[1] >= ay - 2)).toBeTrue();
    expect(below(shallow).length).toBeGreaterThan(0);
    expect(below(getPrefabDefinition("cottage").place(at(0)).blocks)).toHaveLength(0);
  });
});

describe("the abandoned castle prefab", () => {
  const castle = getPrefabDefinition("abandoned_castle");

  it("rolls another castle for another seed, and the same for the same", () => {
    expect(castle.seeded).toBeTrue();
    const a = castle.place(at(0, { seed: 1 }));
    expect(castle.place(at(0, { seed: 1 })).blocks).toEqual(a.blocks);
    expect(castle.place(at(0, { seed: 2 })).blocks).not.toEqual(a.blocks);
  });

  it("centres its footprint on the anchor with its floor in the anchor's cell", () => {
    const { bounds, blocks } = castle.place(at(0));
    expect(Math.abs((bounds.min[0] + bounds.max[0]) / 2 - ANCHOR[0])).toBeLessThanOrEqual(1);
    expect(Math.abs((bounds.min[2] + bounds.max[2]) / 2 - ANCHOR[2])).toBeLessThanOrEqual(1);
    expect(Math.max(...blocks.map((b) => b.position[1]))).toBe(bounds.max[1]);
    expect(bounds.max[1]).toBeGreaterThan(ANCHOR[1] + 4);
  });

  it("raises its plinth to the ground under it, and chests full of loot", () => {
    const sunk = castle.place(at(0, { groundCellY: () => ANCHOR[1] - 3 })).blocks;
    const plinth = sunk.filter((b) => b.position[1] < ANCHOR[1]);
    expect(plinth.length).toBeGreaterThan(0);
    expect(Math.min(...plinth.map((b) => b.position[1]))).toBeGreaterThanOrEqual(ANCHOR[1] - 3);
    const chests = sunk.filter((b) => b.block_type === "CHEST");
    expect(chests.length).toBeGreaterThan(0);
    expect(chests.every((chest) => chest.contents?.some((item) => item !== null))).toBeTrue();
  });
});

describe("parseVoxelModel", () => {
  it("reads layers bottom up, rows north to south, about the middle", () => {
    const voxels = parseVoxelModel({
      legend: { S: { block_type: "STONE" }, w: { block_type: "STONE_STAIRS", facing: "west" } },
      layers: [["S..", ".S.", "..S"], ["...", ".w.", "..."]],
    });
    expect(voxels).toEqual([
      { offset: [-1, 0, -1], block_type: "STONE" },
      { offset: [0, 0, 0], block_type: "STONE" },
      { offset: [1, 0, 1], block_type: "STONE" },
      { offset: [0, 1, 0], block_type: "STONE_STAIRS", facing: "west" },
    ]);
  });

  it("refuses a ragged model or a character it has no block for", () => {
    const legend = { S: { block_type: "STONE" } } as const;
    expect(() => parseVoxelModel({ legend, layers: [["SS", "S"]] })).toThrow();
    expect(() => parseVoxelModel({ legend, layers: [["SS"], ["SS", "SS"]] })).toThrow();
    expect(() => parseVoxelModel({ legend, layers: [["SX"]] })).toThrow();
  });
});
