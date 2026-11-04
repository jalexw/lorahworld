import { describe, expect, it } from "bun:test";
import { Box3, type BufferGeometry } from "three";
import { createWorldBlock, type BlockCellPosition, type BlockType } from "@lorahworld/common/Blocks";
import { blockChunksOf } from "@/stores/block-chunks";
import { selectLoadedFenceRails } from "./fence-rails";
import {
  PICKETS_ALONG_RUN,
  PICKET_POST_HEIGHT,
  createPicketFencePostGeometry,
  createPicketFenceRailGeometry,
  createPicketFenceSectionGeometry,
} from "./picket-fence-appearance";
import { getBlockItemGeometry, getFenceRailGeometry } from "./block-appearance";
import { computeBlockInstancePlacement } from "./block-instance-placement";

function railsOf(blocks: readonly [BlockType, BlockCellPosition][]) {
  return selectLoadedFenceRails(blockChunksOf(blocks.map(([type, cell]) => createWorldBlock(type, cell))));
}

function boundsOf(geometry: BufferGeometry): Box3 {
  return new Box3().setFromBufferAttribute(geometry.getAttribute("position") as never);
}

describe("the white picket fence", () => {
  it("is a slim pointed post in the middle of its cell, standing on the floor", () => {
    const box = boundsOf(createPicketFencePostGeometry());
    expect(box.min.y).toBeCloseTo(0, 5);
    expect(box.max.y).toBeGreaterThan(PICKET_POST_HEIGHT);
    expect(box.max.y).toBeLessThan(1);
    expect(box.max.x - box.min.x).toBeLessThan(0.2);
    expect(computeBlockInstancePlacement("WHITE_PICKET_FENCE", [2, 1, 3]).position).toEqual([2.5, 1, 3.5]);
  });

  it("runs a block of rails with its pickets standing on them between posts", () => {
    const box = boundsOf(createPicketFenceRailGeometry());
    expect(box.min.x).toBeCloseTo(0, 5);
    expect(box.max.x).toBeCloseTo(1, 5);
    expect(PICKETS_ALONG_RUN.every((x) => x > 0 && x < 1)).toBeTrue();
    // The pickets rise over the rails to their points
    expect(box.max.y).toBeGreaterThan(0.75);
    expect(getFenceRailGeometry("picket_fence")).not.toBe(getFenceRailGeometry("fence"));
  });

  it("is a little section of fence in the hand, inside its cell", () => {
    const box = boundsOf(createPicketFenceSectionGeometry());
    expect(box.min.x).toBeGreaterThan(-0.5);
    expect(box.max.x).toBeLessThan(0.5);
    expect(getBlockItemGeometry("picket_fence")).not.toBe(getBlockItemGeometry("fence"));
  });

  it("draws each run in the kind of fence that draws it, and joins the oak fence", () => {
    const rails = railsOf([
      ["WHITE_PICKET_FENCE", [0, 0, 0]],
      ["WHITE_PICKET_FENCE", [1, 0, 0]],
      ["OAK_FENCE", [2, 0, 0]],
    ]);
    // Each pair is drawn from its west fence: picket → picket, picket → oak
    expect(rails).toHaveLength(2);
    expect(rails.every((rail) => rail.block_type === "WHITE_PICKET_FENCE")).toBeTrue();
    const oak = railsOf([
      ["OAK_FENCE", [0, 0, 0]],
      ["WHITE_PICKET_FENCE", [1, 0, 0]],
    ]);
    expect(oak.map((rail) => rail.block_type)).toEqual(["OAK_FENCE"]);
  });
});
