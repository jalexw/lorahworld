import { afterEach, describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import ChunkCoordinates from "@/ChunkCoordinates";
import TerrainMap from "@/Terrain/TerrainMap";
import { resolveTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator";
import {
  createWorldBlock,
  createWorldCollision,
  removeWorldBlock,
  setWorldBlock,
} from "@/Blocks";
import { setPerfSink } from "@/Perf";
import { createDefaultGameState } from "./createDefaultGameState";
import { groundSamplerForGameState, worldCollisionForGameState } from "./ground-sampler";
import type { ILorahworldServerGameState } from "./game-state-schema";

const config = MockServerConfig;
const CHUNK: number = config.chunk_size;

function generate(state: ILorahworldServerGameState, x: number, y: number): void {
  new TerrainMap(state.world, state.terrain, config, {
    blocks: state.blocks,
    generator: resolveTerrainGenerator("biome_v1"),
  }).loadChunkTerrains(new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size: CHUNK }));
}

/** Every column and a grid of points agree with a collision built from scratch. */
function expectMatchesFullBuild(state: ILorahworldServerGameState): void {
  const incremental = worldCollisionForGameState(state, CHUNK);
  const full = createWorldCollision(Object.values(state.terrain.terrains), state.blocks, CHUNK);
  for (let x = -2 * CHUNK; x < 3 * CHUNK; x++) {
    for (let z = -2 * CHUNK; z < 3 * CHUNK; z++) {
      expect(incremental.solidBlockCellsInColumn(x, z)).toEqual(full.solidBlockCellsInColumn(x, z));
      expect(incremental.sampleTerrainHeight(x + 0.37, z + 0.61)).toBe(
        full.sampleTerrainHeight(x + 0.37, z + 0.61),
      );
    }
  }
}

afterEach(() => setPerfSink(null));

describe("incremental world collision", () => {
  test("keeps up with generated chunks and block edits without rebuilding", () => {
    const state = structuredClone(createDefaultGameState("collision-test"));
    generate(state, 0, 0);
    expectMatchesFullBuild(state);

    let rebuilds = 0;
    setPerfSink({
      measure: (_label, fn) => fn(),
      count: (label, n) => {
        if (label === "collision.rebuilds") rebuilds += n;
      },
    });
    // New terrain (and its trees) beside the indexed chunk
    generate(state, 1, 0);
    generate(state, -1, 1);
    expectMatchesFullBuild(state);
    // A pillar placed, then partly broken, and a block replaced in place
    setWorldBlock(state.blocks, createWorldBlock("STONE", [3, 5, 3]), CHUNK);
    setWorldBlock(state.blocks, createWorldBlock("STONE", [3, 7, 3]), CHUNK);
    setWorldBlock(state.blocks, createWorldBlock("STONE", [12, 2, 4]), CHUNK);
    expectMatchesFullBuild(state);
    removeWorldBlock(state.blocks, [3, 5, 3], CHUNK);
    setWorldBlock(state.blocks, createWorldBlock("FLOWER", [12, 2, 4]), CHUNK);
    expectMatchesFullBuild(state);
    expect(rebuilds).toBe(0);
    // The heightfield view follows the same index
    expect(groundSamplerForGameState(state, CHUNK)(3.5, 3.5)).toBeGreaterThanOrEqual(8);
  });

  test("a different block record builds afresh", () => {
    const state = structuredClone(createDefaultGameState("collision-test"));
    generate(state, 0, 0);
    worldCollisionForGameState(state, CHUNK);
    state.blocks = structuredClone(state.blocks);
    setWorldBlock(state.blocks, createWorldBlock("STONE", [2, 9, 2]), CHUNK);
    expectMatchesFullBuild(state);
  });
});
