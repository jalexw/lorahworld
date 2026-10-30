import { describe, expect, test } from "bun:test";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import { createHeightfieldTerrain } from "@lorahworld/common/Terrain";
import { planMapEditApplication } from "./map-edit-application";

describe("applying a map edit", () => {
  test("keeps the cells of the chunks held, every tile, and the reshaped chunks held", () => {
    const tile = createHeightfieldTerrain({
      id: crypto.randomUUID(),
      terrain_type: "GRASS",
      origin_x: 0,
      origin_z: 0,
      width: 10,
      length: 10,
      heightAt: () => 1,
    });
    const held = new Set(["(0,0)"]);
    const plan = planMapEditApplication(
      {
        broken: [
          [1, 0, 1],
          [15, 0, 1],
        ],
        placed: [createWorldBlock("OAK_PLANKS", [2, 0, 2]), createWorldBlock("OAK_PLANKS", [2, 0, 25])],
        terrain: [tile],
        terrain_chunks: [
          [0, 0],
          [0, 0],
          [3, 3],
        ],
      },
      (chunk_id) => held.has(chunk_id),
    );
    expect(plan.broken).toEqual([[1, 0, 1]]);
    expect(plan.placed.map((block) => block.position)).toEqual([[2, 0, 2]]);
    expect(plan.terrain).toEqual([tile]);
    expect(plan.reshaped_chunks).toEqual(["(0,0)"]);
  });
});
