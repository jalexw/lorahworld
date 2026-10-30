import { describe, expect, it } from "bun:test";
import { Matrix4, Vector3 } from "three";
import { createWorldBlock, type BlockCellPosition, type BlockType } from "@lorahworld/common/Blocks";
import { blockChunksOf } from "@/stores/block-chunks";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { fenceRailMatrix, sameFenceRails, selectLoadedFenceRails } from "./fence-rails";
import { createFenceSectionGeometry, createFencePostGeometry } from "./fence-block-appearance";
import { FENCE_SPRITES } from "../textures/fence-sprites";
import { expectIcon, publicAssetExists } from "../textures/sprite-test-helpers";

function railsOf(blocks: readonly [BlockType, BlockCellPosition][]) {
  return selectLoadedFenceRails(blockChunksOf(blocks.map(([type, cell]) => createWorldBlock(type, cell))));
}

/** Where a rail ends: its post's middle carried along its run. */
function railEnd(rail: ReturnType<typeof railsOf>[number]): [number, number, number] {
  const end = new Vector3(1, 0, 0).applyMatrix4(fenceRailMatrix(rail, new Matrix4()));
  return [end.x, end.y, end.z].map((v) => Math.round(v * 1000) / 1000) as [number, number, number];
}

describe("fence rails", () => {
  it("leaves a lone fence a bare post", () => {
    expect(railsOf([["OAK_FENCE", [0, 0, 0]]])).toEqual([]);
  });

  it("joins a line of fences post to post, one rail between each pair", () => {
    const rails = railsOf([
      ["OAK_FENCE", [0, 2, 0]],
      ["OAK_FENCE", [1, 2, 0]],
      ["OAK_FENCE", [2, 2, 0]],
    ]);
    expect(rails).toHaveLength(2);
    expect(rails.map(railEnd).sort()).toEqual([
      [1.5, 2, 0.5],
      [2.5, 2, 0.5],
    ]);
  });

  it("turns a corner, and runs half a block into a wall it meets", () => {
    const rails = railsOf([
      ["OAK_FENCE", [0, 0, 0]],
      ["OAK_FENCE", [0, 0, 1]], // south of the corner
      ["OAK_FENCE", [1, 0, 0]], // east of it
      ["OAK_PLANKS", [-1, 0, 0]], // a wall to the west
    ]);
    expect(rails.map(railEnd).sort()).toEqual([
      [0, 0, 0.5],
      [0.5, 0, 1.5],
      [1.5, 0, 0.5],
    ]);
    expect(rails.find((rail) => railEnd(rail)[0] === 0)?.length).toBe(0.5);
  });

  it("joins fences across a chunk border, whichever chunk holds which", () => {
    const rails = railsOf([
      ["OAK_FENCE", [-1, 0, 5]],
      ["OAK_FENCE", [0, 0, 5]],
    ]);
    expect(rails.map(railEnd)).toEqual([[0.5, 0, 5.5]]);
  });

  it("ignores fences at another height, and plants beside it", () => {
    expect(
      railsOf([
        ["OAK_FENCE", [0, 0, 0]],
        ["OAK_FENCE", [1, 1, 0]],
        ["ROSE", [0, 0, 1]],
      ]),
    ).toEqual([]);
  });

  it("knows the same rails from different lists", () => {
    const a = railsOf([["OAK_FENCE", [0, 0, 0]], ["OAK_FENCE", [1, 0, 0]]]);
    const b = railsOf([["OAK_FENCE", [0, 0, 0]], ["OAK_FENCE", [1, 0, 0]], ["ROSE", [5, 0, 5]]]);
    expect(sameFenceRails(a, b)).toBeTrue();
    expect(sameFenceRails(a, [])).toBeFalse();
  });
});

describe("the fence's look", () => {
  it("keeps its post and its held section inside the cell, on its floor", () => {
    for (const geometry of [createFencePostGeometry(), createFenceSectionGeometry()]) {
      geometry.computeBoundingBox();
      const box = geometry.boundingBox!;
      expect(box.min.y).toBeCloseTo(0, 6);
      expect(box.max.y).toBeLessThanOrEqual(1 + 1e-6);
      for (const value of [box.min.x, box.max.x, box.min.z, box.max.z]) {
        expect(Math.abs(value)).toBeLessThanOrEqual(0.5);
      }
    }
  });

  it("has an icon, its PNG written", () => {
    expectIcon(FENCE_SPRITES.oak_fence(), 60);
    const { icon_path } = getItemTypeDefinition("oak_fence");
    expect(icon_path).toBe("/items/oak_fence.png");
    expect(publicAssetExists(icon_path)).toBeTrue();
  });
});
