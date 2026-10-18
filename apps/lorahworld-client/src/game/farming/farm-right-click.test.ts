import { describe, expect, test } from "bun:test";
import {
  blockCellKey,
  createWorldBlock,
  type TWorldTargetRaycastHit,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import type { ITerrainSurfaceSample } from "@lorahworld/common/Farming";
import {
  blockLeftBehindWhenBroken,
  optimisticFarmingBlock,
  resolveFarmingRightClick,
} from "./farm-right-click";

function world(...blocks: WorldBlockDefinition[]) {
  const map = new Map(blocks.map((block) => [blockCellKey(...block.position), block]));
  return (x: number, y: number, z: number) => map.get(blockCellKey(x, y, z));
}

const grass = (): ITerrainSurfaceSample => ({ terrain_type: "GRASS", height: 0, rest_cell_y: 0 });
const onGround: TWorldTargetRaycastHit = {
  kind: "terrain",
  point: [2.5, -0.01, 0.5],
  place_cell: [2, 0, 0],
  distance: 2,
};
const atBlock = (cell: [number, number, number], place_cell: [number, number, number] | null) =>
  ({ kind: "block", cell, place_cell, distance: 2 }) as const;

describe("resolveFarmingRightClick", () => {
  test("harvests a full hive or ripe wheat whatever is held", () => {
    const hive = createWorldBlock("BEE_HIVE", [1, 3, 1], { growth_stage: 4 });
    for (const held of [undefined, { kind: "till" } as const, { kind: "consume", heal_amount: 1, heal_duration_seconds: 1 } as const]) {
      expect(
        resolveFarmingRightClick({ target: atBlock([1, 3, 1], [1, 3, 2]), blockAt: world(hive), terrainSurfaceAt: grass, held }),
      ).toEqual({ kind: "harvest", cell: [1, 3, 1], block: hive });
    }
    // Not yet full: nothing to harvest, and nothing else to do bare-handed
    const filling = createWorldBlock("BEE_HIVE", [1, 3, 1], { growth_stage: 2 });
    expect(
      resolveFarmingRightClick({ target: atBlock([1, 3, 1], null), blockAt: world(filling), terrainSurfaceAt: grass, held: undefined }),
    ).toBeNull();
  });

  test("a hoe tills the ground under the crosshair, clearing a grass tuft", () => {
    expect(
      resolveFarmingRightClick({ target: onGround, blockAt: world(), terrainSurfaceAt: grass, held: { kind: "till" } }),
    ).toEqual({ kind: "till", cell: [2, 0, 0], clears: null });
    const tuft = createWorldBlock("TALL_GRASS", [2, 0, 0]);
    expect(
      resolveFarmingRightClick({ target: atBlock([2, 0, 0], [2, 1, 0]), blockAt: world(tuft), terrainSurfaceAt: grass, held: { kind: "till" } }),
    ).toEqual({ kind: "till", cell: [2, 0, 0], clears: "TALL_GRASS" });
  });

  test("a hoe tills the top of a dirt block but not sand", () => {
    const dirt = createWorldBlock("DIRT", [2, 0, 0]);
    expect(
      resolveFarmingRightClick({ target: atBlock([2, 0, 0], [2, 1, 0]), blockAt: world(dirt), terrainSurfaceAt: grass, held: { kind: "till" } }),
    ).toEqual({ kind: "till", cell: [2, 1, 0], clears: null });
    expect(
      resolveFarmingRightClick({
        target: onGround,
        blockAt: world(),
        terrainSurfaceAt: () => ({ terrain_type: "SAND", height: 0, rest_cell_y: 0 }),
        held: { kind: "till" },
      }),
    ).toBeNull();
  });

  test("seeds are sown on tilled soil only", () => {
    const soil = createWorldBlock("TILLED_SOIL", [2, 0, 0]);
    const seeds = { kind: "plant", block_type: "WHEAT" } as const;
    expect(
      resolveFarmingRightClick({ target: atBlock([2, 0, 0], [2, 1, 0]), blockAt: world(soil), terrainSurfaceAt: grass, held: seeds }),
    ).toEqual({ kind: "plant", cell: [2, 0, 0], crop: "WHEAT" });
    expect(
      resolveFarmingRightClick({ target: onGround, blockAt: world(), terrainSurfaceAt: grass, held: seeds }),
    ).toBeNull();
  });
});

describe("optimistic farming blocks", () => {
  test("a broken crop leaves its soil, anything else leaves nothing", () => {
    expect(blockLeftBehindWhenBroken(createWorldBlock("WHEAT", [1, 0, 1], { growth_stage: 4 }))).toEqual(
      createWorldBlock("TILLED_SOIL", [1, 0, 1]),
    );
    expect(blockLeftBehindWhenBroken(createWorldBlock("BEE_HIVE", [1, 0, 1]))).toBeNull();
    expect(blockLeftBehindWhenBroken(createWorldBlock("DIRT", [1, 0, 1]))).toBeNull();
  });

  test("tilling shows soil, sowing shows the crop at its first stage", () => {
    expect(optimisticFarmingBlock({ kind: "till", cell: [0, 0, 0], clears: null })?.block_type).toBe("TILLED_SOIL");
    expect(optimisticFarmingBlock({ kind: "plant", cell: [0, 0, 0], crop: "WHEAT" })).toEqual(
      createWorldBlock("WHEAT", [0, 0, 0], { growth_stage: 0 }),
    );
  });
});
