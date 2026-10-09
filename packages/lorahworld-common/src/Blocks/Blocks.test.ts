import { describe, it, expect } from "bun:test";
import { z } from "zod";
import {
  blockCellChunkId,
  blockCellContaining,
  blockCellKey,
  createWorldBlock,
  createWorldBlockDefinitionSchema,
  parseBlockCellKey,
  BLOCK_SIZE,
} from "./Block";
import {
  DUNGEON_BLOCK_TYPES,
} from "./dungeon-block-types";
import { isBlockTypeUnbreakable, isPortalBlockType, isSolidBlockShape } from "./BlockType";
import {
  blocksInChunk,
  createEmptyWorldBlockData,
  createWorldBlockDataSchema,
  getWorldBlock,
  removeWorldBlock,
  setWorldBlock,
} from "./WorldBlockData";
import {
  createBlockColumnTopSampler,
  createWorldGroundHeightSampler,
} from "./block-collision";
import { raycastWorldTarget } from "./block-raycast";
import { listBlockTypeDefinitions } from "./BlockType";
import type { FlatTerrainDefinition, ShallowRampTerrainDefinition } from "@/Terrain";
import BLANK_EXAMPLE_UUID from "@/blank-example-uuid";

const CHUNK_SIZE = 10;

const flatTile = (origin: [number, number, number]): FlatTerrainDefinition => ({
  type: "terrain",
  id: BLANK_EXAMPLE_UUID,
  geometry_type: "flat",
  terrain_type: "GRASS",
  width: CHUNK_SIZE,
  length: CHUNK_SIZE,
  origin,
});

describe("Block type registry", () => {
  it("keeps every decoration shape non-solid (decorations are walked through)", () => {
    const definitions = listBlockTypeDefinitions();
    expect(definitions.length).toBeGreaterThan(0);
    for (const definition of definitions) {
      if (!isSolidBlockShape(definition.shape)) {
        expect(definition.solid).toBe(false);
      }
    }
    expect(definitions.some((d) => d.shape === "cross")).toBe(true);
    expect(definitions.some((d) => d.shape === "rock_pile")).toBe(true);
    expect(definitions.some((d) => d.shape === "bush")).toBe(true);
    expect(definitions.some((d) => d.shape === "berry_bush")).toBe(true);
  });

  it("ground decorations never raise the ground", () => {
    const sample = createBlockColumnTopSampler([
      createWorldBlock("TALL_GRASS", [0, 0, 0]),
      createWorldBlock("FLOWER", [1, 0, 0]),
      createWorldBlock("STONES", [2, 0, 0]),
      createWorldBlock("BUSH", [3, 0, 0]),
      createWorldBlock("BERRY_BUSH", [4, 0, 0]),
    ]);
    expect(sample(0.5, 0.5)).toBeNull();
    expect(sample(1.5, 0.5)).toBeNull();
    expect(sample(2.5, 0.5)).toBeNull();
    expect(sample(3.5, 0.5)).toBeNull();
    expect(sample(4.5, 0.5)).toBeNull();
  });
});

describe("Block cell math", () => {
  it("round-trips cell keys", () => {
    expect(blockCellKey(3, -2, 17)).toBe("3,-2,17");
    expect(parseBlockCellKey("3,-2,17")).toEqual([3, -2, 17]);
    expect(() => blockCellKey(0.5, 0, 0)).toThrow(TypeError);
    expect(() => parseBlockCellKey("1,2" as never)).toThrow(TypeError);
  });

  it("maps world points to their containing cell", () => {
    expect(blockCellContaining(0.5, 1.99, -0.01)).toEqual([0, 1, -1]);
    expect(blockCellContaining(-3.5, 0, 10)).toEqual([-4, 0, 10]);
  });

  it("maps block cells to chunks (chunk y = world z)", () => {
    expect(blockCellChunkId(0, 0, CHUNK_SIZE)).toBe("(0,0)");
    expect(blockCellChunkId(9, 10, CHUNK_SIZE)).toBe("(0,1)");
    expect(blockCellChunkId(-1, -10, CHUNK_SIZE)).toBe("(-1,-1)");
  });

  it("validates block definitions against the schema", () => {
    const schema = createWorldBlockDefinitionSchema(z);
    expect(
      schema.safeParse(createWorldBlock("DIRT", [1, 2, 3])).success,
    ).toBe(true);
    expect(
      schema.safeParse({ type: "block", block_type: "DIRT", position: [0.5, 0, 0] })
        .success,
    ).toBe(false);
    expect(
      schema.safeParse({ type: "block", block_type: "LAVA", position: [0, 0, 0] })
        .success,
    ).toBe(false);
  });
});

describe("WorldBlockData", () => {
  it("sets, gets, removes blocks and maintains the chunk index + revision", () => {
    const data = createEmptyWorldBlockData();
    const block = createWorldBlock("STONE", [3, 0, 12]);
    setWorldBlock(data, block, CHUNK_SIZE);
    expect(data.revision).toBe(1);
    expect(getWorldBlock(data, [3, 0, 12])).toEqual(block);
    expect(blocksInChunk(data, "(0,1)")).toEqual([block]);
    expect(blocksInChunk(data, "(0,0)")).toEqual([]);

    const removed = removeWorldBlock(data, [3, 0, 12], CHUNK_SIZE);
    expect(removed).toEqual(block);
    expect(data.revision).toBe(2);
    expect(getWorldBlock(data, [3, 0, 12])).toBeUndefined();
    expect(blocksInChunk(data, "(0,1)")).toEqual([]);
    expect(data.chunks["(0,1)"]).toBeUndefined();

    expect(removeWorldBlock(data, [3, 0, 12], CHUNK_SIZE)).toBeUndefined();
    expect(data.revision).toBe(2); // no-op removals don't bump the revision
  });

  it("replacing a block in place keeps a single chunk index entry", () => {
    const data = createEmptyWorldBlockData();
    setWorldBlock(data, createWorldBlock("DIRT", [0, 0, 0]), CHUNK_SIZE);
    setWorldBlock(data, createWorldBlock("SAND", [0, 0, 0]), CHUNK_SIZE);
    expect(data.chunks["(0,0)"]).toEqual(["0,0,0"]);
    expect(getWorldBlock(data, [0, 0, 0])?.block_type).toBe("SAND");
    expect(data.revision).toBe(2);
  });

  it("validates against its schema", () => {
    const schema = createWorldBlockDataSchema(z);
    const data = createEmptyWorldBlockData();
    setWorldBlock(data, createWorldBlock("WOOD_LOG", [5, 2, -3]), CHUNK_SIZE);
    expect(schema.safeParse(data).success).toBe(true);
  });
});

describe("Block collision (heightfield integration)", () => {
  it("solid blocks raise the ground to their column top; leaves do not", () => {
    const blocks = [
      createWorldBlock("DIRT", [0, 0, 0]),
      createWorldBlock("DIRT", [0, 1, 0]),
      createWorldBlock("LEAVES", [2, 4, 0]),
    ];
    const sample = createBlockColumnTopSampler(blocks);
    expect(sample(0.5, 0.5)).toBe(2); // stacked two high
    expect(sample(2.5, 0.5)).toBeNull(); // leaves are non-solid
    expect(sample(5, 5)).toBeNull(); // empty column
  });

  it("composes terrain and blocks; the higher surface wins", () => {
    const terrain = [flatTile([0, 0, 0])];
    const blocks = [
      createWorldBlock("STONE", [2, 0, 2]), // on the tile: top = 1
      createWorldBlock("STONE", [4, -3, 4]), // buried below the tile
    ];
    const sample = createWorldGroundHeightSampler(terrain, blocks, CHUNK_SIZE);
    expect(sample(2.5, 2.5)).toBe(1); // block top beats tile
    expect(sample(4.5, 4.5)).toBe(0); // tile beats buried block
    expect(sample(7.5, 7.5)).toBe(0); // plain tile
  });

  it("blocks embedded in a ramp read as their flat top where they poke out", () => {
    const ramp: ShallowRampTerrainDefinition = {
      type: "terrain",
      id: BLANK_EXAMPLE_UUID,
      geometry_type: "shallow_ramp",
      terrain_type: "GRASS",
      width: CHUNK_SIZE,
      length: CHUNK_SIZE,
      origin: [0, 0, 0],
      ascending: "east",
      rise: 1,
    };
    // Ramp height at x=5.5 is 0.55; a block at level 0 pokes out 0.45
    const sample = createWorldGroundHeightSampler(
      [ramp],
      [createWorldBlock("DIRT", [5, 0, 5])],
      CHUNK_SIZE,
    );
    expect(sample(5.5, 5.5)).toBe(1); // block top
    expect(sample(9.5, 5.5)).toBeCloseTo(0.95); // bare ramp further up
  });
});

describe("raycastWorldTarget", () => {
  const flat = flatTile([0, 0, 0]);
  const terrainSampler = (x: number, z: number): number => {
    return x >= 0 && x <= CHUNK_SIZE && z >= 0 && z <= CHUNK_SIZE ? 0 : -100;
  };
  void flat;

  it("hits a block and names the cell in front of it for placement", () => {
    const occupied = new Set(["5,0,5"]);
    const hit = raycastWorldTarget({
      origin: [2.5, 0.5, 5.5],
      direction: [1, 0, 0],
      max_distance: 8,
      isBlockAt: (x, y, z) => occupied.has(`${x},${y},${z}`),
    });
    expect(hit).not.toBeNull();
    expect(hit!.kind).toBe("block");
    if (hit!.kind === "block") {
      expect(hit!.cell).toEqual([5, 0, 5]);
      expect(hit!.place_cell).toEqual([4, 0, 5]);
    }
  });

  it("hits the terrain surface and places into the cell containing it", () => {
    const hit = raycastWorldTarget({
      origin: [1.5, 1.7, 1.5],
      direction: [1, -0.6, 0],
      max_distance: 10,
      isBlockAt: () => false,
      sampleTerrainHeight: terrainSampler,
    });
    expect(hit).not.toBeNull();
    expect(hit!.kind).toBe("terrain");
    if (hit!.kind === "terrain") {
      expect(hit!.place_cell[1]).toBe(0); // resting on the flat surface
      expect(hit!.distance).toBeGreaterThan(0);
    }
  });

  it("returns null when nothing is within reach", () => {
    const hit = raycastWorldTarget({
      origin: [0.5, 5, 0.5],
      direction: [0, 1, 0], // straight up at empty sky
      max_distance: 10,
      isBlockAt: () => false,
      sampleTerrainHeight: terrainSampler,
    });
    expect(hit).toBeNull();
  });

  it("never returns a place cell when the ray starts inside a block", () => {
    const occupied = new Set(["0,0,0"]);
    const hit = raycastWorldTarget({
      origin: [0.5, 0.5, 0.5],
      direction: [1, 0, 0],
      max_distance: 3,
      isBlockAt: (x, y, z) => occupied.has(`${x},${y},${z}`),
    });
    // The ray exits the block it started in without re-entering it; the next
    // cells are empty, so nothing is hit.
    expect(hit).toBeNull();
  });
});

describe("dungeon blocks", () => {
  const schema = createWorldBlockDefinitionSchema(z);

  it("lets a dungeon rift carry a destination like a portal, and nothing else of the dungeon's", () => {
    const rift = createWorldBlock("DUNGEON_PORTAL", [0, 0, 0], { portal_destination: "dungeon-a" });
    expect(schema.safeParse(rift).success).toBe(true);
    expect(() => createWorldBlock("DUNGEON_WALL", [0, 0, 0], { portal_destination: "x" })).toThrow();
    expect(
      schema.safeParse({ type: "block", block_type: "DUNGEON_GATE", position: [0, 0, 0], portal_destination: "x" })
        .success,
    ).toBe(false);
  });

  it("are breakable but for the rift and its stone, and only the rift is a portal", () => {
    // A dungeon's walls stand because its world disallows building; only
    // the rift is the world's own, wherever it opens
    for (const block_type of DUNGEON_BLOCK_TYPES) {
      expect(isBlockTypeUnbreakable(block_type)).toBe(
        block_type === "DUNGEON_PORTAL" || block_type === "DUNGEON_GATE",
      );
      expect(isPortalBlockType(block_type)).toBe(block_type === "DUNGEON_PORTAL");
    }
    expect(isBlockTypeUnbreakable("STONE")).toBe(false);
    expect(isPortalBlockType("PORTAL")).toBe(true);
  });
});
