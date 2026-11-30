// SprintStreaming.test.ts
//
// Sprinting through the world, client side: a player streams a generated
// biome_v2 world into the real stores and crosses a chunk border again and
// again (a crossing a second at a sprint), while everything the game
// recomputes on a store change is re-run (simulate-sprint-streaming.ts).
// What a crossing costs must be proportional to the chunks that came and
// went — the column streamed in ahead, the column evicted behind — never to
// everything loaded: when it was, every crossing at render distance 14
// copied and re-scanned some 36k blocks several times over (hundreds of
// milliseconds a crossing, the lag of sprinting). Asserted as counts of
// work done, which do not depend on how fast the machine is; the timings
// are `bun run perf:sprint`'s.

import { describe, expect, test } from "bun:test";
import { simulateSprintStreaming, type ISprintCrossing } from "./simulate-sprint-streaming";
import { EVICTION_BUFFER_CHUNKS } from "../evict-loaded-chunks";
import { TERRAIN_REGION_CHUNKS } from "@/game/world/terrain/regions/terrain-regions";

// Past the server's push radius (5), so every crossing also queries; kept
// below the cap of 14 only so the generated world stays quick to make
const RENDER_DISTANCE = 10 as const satisfies number;
const CROSSINGS = 10 as const satisfies number;
/** Chunks along a column of the render square. */
const COLUMN: number = 2 * RENDER_DISTANCE + 1;

const { join, crossings } = simulateSprintStreaming({
  render_distance: RENDER_DISTANCE,
  crossings: CROSSINGS,
});
/** Crossings once eviction has started dropping a column every time. */
const steady: ISprintCrossing[] = crossings.slice(EVICTION_BUFFER_CHUNKS + 2);

const sum = (crossing: ISprintCrossing, of: (step: ISprintCrossing["steps"][number]) => number): number =>
  crossing.steps.reduce((total, step) => total + of(step), 0);

describe("sprinting through a generated world past the push radius (client streaming)", () => {
  test("joins with the whole render square loaded", () => {
    // Chunks holding blocks: all but a few — the spawn plaza's where the
    // town built nothing (a stretch of road, the fields' edge) lie bare
    expect(join.chunks_held).toBeGreaterThan(COLUMN * COLUMN * 0.85);
    expect(join.blocks_held).toBeGreaterThan(1000);
  });

  test("indexes only the column that streamed in for the prediction's collision", () => {
    for (const crossing of steady) {
      expect(sum(crossing, (step) => step.consumers.chunks_indexed)).toBeLessThanOrEqual(COLUMN);
    }
  });

  test("writes the new blocks' instances and nothing else", () => {
    for (const crossing of steady) {
      expect(sum(crossing, (step) => step.consumers.instances_written)).toBe(
        sum(crossing, (step) => step.new_blocks),
      );
    }
  });

  test("rebuilds only the leading edge's terrain regions, each once", () => {
    // The column ahead lands in one column of regions; the trailing edge
    // drops whole regions, which need no rebuild
    const leadingRegions: number = Math.ceil(COLUMN / TERRAIN_REGION_CHUNKS) + 1;
    for (const crossing of steady) {
      expect(crossing.regions.rebuilt).toBeLessThanOrEqual(leadingRegions);
    }
  });

  test("keeps what is loaded bounded by the render distance", () => {
    const kept: number = 2 * (RENDER_DISTANCE + EVICTION_BUFFER_CHUNKS) + 1;
    for (const crossing of steady) {
      expect(crossing.chunks_held).toBeLessThanOrEqual(kept * kept);
    }
  });

  test("the pending-edit sweep costs nothing with no edits in flight", () => {
    for (const crossing of steady) {
      const sweep = crossing.steps.find((step) => step.kind === "sweep")!;
      expect(sweep.consumers.chunks_indexed).toBe(0);
      expect(sweep.consumers.groups_changed).toBe(0);
      expect(sweep.consumers.regions_changed).toBe(0);
    }
  });
});
