import { describe, expect, it } from "bun:test";
import { createWorldBlock, type WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { blockChunksOf, withBlocksSaved } from "@/stores/block-chunks";
import { createLifeStreamingConsumers } from "./life-streaming-consumers";

/** A strip of chunks along x, each with a rose bed, a maple canopy, every third a campfire and every fourth a fountain. */
function strip(from: number, to: number): WorldBlockDefinition[] {
  const blocks: WorldBlockDefinition[] = [];
  for (let chunk = from; chunk < to; chunk++) {
    const x0: number = chunk * 10;
    for (let i = 0; i < 6; i++) {
      blocks.push(createWorldBlock("ROSE", [x0 + i, 0, i]));
      blocks.push(createWorldBlock("MAPLE_LEAVES", [x0 + i, 6, 5]));
    }
    if (chunk % 3 === 0) {
      blocks.push(createWorldBlock("CAMPFIRE", [x0 + 8, 0, 8]));
    }
    if (chunk % 4 === 0) {
      blocks.push(createWorldBlock("FOUNTAIN", [x0 + 2, 0, 8]));
    }
  }
  return blocks;
}

describe("ambient life streaming consumers", () => {
  it("pick each effect's sources near the viewer", () => {
    const consumers = createLifeStreamingConsumers();
    const picks = consumers.update(blockChunksOf(strip(-5, 5)), 0, 1, 0);
    expect(picks.butterflies).toBeGreaterThan(0);
    // No terrain is loaded in the test, so no canopy has known ground under it
    expect(picks.leaf_emitters).toBe(0);
    expect(picks.smoke_sources).toBeGreaterThan(0);
    expect(picks.fountains).toBeGreaterThan(0);
  });

  it("follow the viewer as chunks stream in ahead and the old ones fall behind", () => {
    const consumers = createLifeStreamingConsumers();
    let chunks = blockChunksOf(strip(-5, 5));
    consumers.update(chunks, 0, 1, 0);
    chunks = withBlocksSaved(chunks, strip(5, 15));
    const ahead = consumers.update(chunks, 100, 1, 0);
    expect(ahead.butterflies).toBeGreaterThan(0);
    expect(ahead.smoke_sources).toBeGreaterThan(0);
    expect(ahead.fountains).toBeGreaterThan(0);
  });
});
