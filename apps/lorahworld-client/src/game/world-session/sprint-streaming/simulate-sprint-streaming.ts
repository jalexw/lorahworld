// simulate-sprint-streaming.ts
//
// A player sprinting through a generated world, as the client's streaming
// path sees it: no browser, no renderer, but the real stores and every
// consumer the game re-runs when they change (`streaming-consumers.ts`).
// The player joins — the server pushes its square around them, the client
// queries the rest of its render distance — then crosses a chunk border
// eastward again and again. On each crossing the server pushes the column
// entering its push square, the client's query brings the column entering
// its render distance, and once the player is past, eviction drops the
// column that fell out of range (TerrainProvider runs it at idle time, a
// pass of its own). Every store change re-runs the consumers, which is
// what the game does at most once per change (it coalesces some per frame).
//
// What a crossing costs here is what sprinting — a crossing every second
// at 10.4 m/s across 10-unit chunks — costs the main thread on top of
// drawing, so the per-crossing numbers must stay small and proportional
// to the chunks that came and went, never to everything loaded.

import { DefaultChunkRenderDistance } from "@lorahworld/common/LorahworldServerConfig";
import useBlocksStore from "@/stores/useBlocksStore";
import { countBlocks } from "@/stores/block-chunks";
import { applyTerrainChunkPayload } from "../apply-terrain-chunk-payload";
import { clearWorldScopedStores } from "../clear-world-scoped-stores";
import { evictLoadedChunksOutside } from "../evict-loaded-chunks";
import { chunkSquare, createGeneratedWorld } from "../generated-world";
import {
  StreamingConsumers,
  type IConsumerRun,
  type IRegionDrain,
  type TConsumerTimes,
} from "./streaming-consumers";

export interface ISprintStreamingOptions {
  /** The client's render distance in chunks. */
  render_distance: number;
  /** Chunk borders crossed after joining. */
  crossings: number;
  /** The server's push radius (its chunk_render_distance). */
  push_radius?: number;
  world_id?: string;
}

/** One store change and what re-running the consumers after it cost. */
export interface IStreamingStep {
  kind: "push" | "query" | "evict" | "sweep";
  /** Milliseconds applying it to the stores. */
  apply_ms: number;
  /** Blocks it newly stored. */
  new_blocks: number;
  consumers: IConsumerRun;
}

export interface ISprintCrossing {
  /** The chunk the player crossed into. */
  chunk: [number, number];
  steps: IStreamingStep[];
  /** The terrain regions it changed, rebuilt a frame's budget at a time. */
  regions: IRegionDrain;
  /** The idle-time work it left (the minimap's raster), in one go. */
  idle_ms: number;
  /** Everything the crossing cost: applying, consumers and region rebuilds. */
  total_ms: number;
  blocks_held: number;
  chunks_held: number;
}

export interface ISprintStreamingResult {
  join: ISprintCrossing;
  crossings: ISprintCrossing[];
}

const CHUNK_SIZE = 10 as const satisfies number;

/** Where the sprinting player stands in a chunk along the path. */
function viewerIn(chunk_x: number): [number, number, number] {
  return [(chunk_x + 0.5) * CHUNK_SIZE, 8, CHUNK_SIZE / 2];
}

function consumersMs(times: TConsumerTimes): number {
  return Object.values(times).reduce((sum, ms) => sum + ms, 0);
}

export function simulateSprintStreaming({
  render_distance,
  crossings,
  push_radius = DefaultChunkRenderDistance,
  world_id = "sprint-streaming",
}: ISprintStreamingOptions): ISprintStreamingResult {
  clearWorldScopedStores();
  const world = createGeneratedWorld(world_id);
  const consumers = new StreamingConsumers();

  function crossInto(chunk_x: number, steps: IStreamingStep[]): ISprintCrossing {
    // A crossing a second at a sprint leaves the queue some sixty frames
    const regions: IRegionDrain = consumers.drainRegions(viewerIn(chunk_x));
    const idle_ms: number = consumers.idle();
    const total_ms: number = steps.reduce(
      (sum, step) => sum + step.apply_ms + consumersMs(step.consumers.ms),
      regions.total_ms + idle_ms,
    );
    const { block_chunks } = useBlocksStore.getState();
    return {
      chunk: [chunk_x, 0],
      steps,
      regions,
      idle_ms,
      total_ms,
      blocks_held: countBlocks(block_chunks),
      chunks_held: block_chunks.size,
    };
  }

  function step(kind: IStreamingStep["kind"], chunk_x: number, change: () => number): IStreamingStep {
    const started: number = performance.now();
    const new_blocks: number = change();
    const apply_ms: number = performance.now() - started;
    return { kind, apply_ms, new_blocks, consumers: consumers.run(viewerIn(chunk_x)) };
  }

  // The payload is gathered (the server's work) before the clock starts
  const payload = (chunks: [number, number][]): (() => number) => {
    const event = world.payload(chunks);
    return () => applyTerrainChunkPayload(event).blocks;
  };
  const square = (x: number, radius: number) => chunkSquare(x, 0, radius);
  // Generate everything a run streams before timing any of it: the server
  // has its chunks (preloaded or persisted) long before the client needs them
  const reach: number = Math.max(render_distance, push_radius);
  for (let x = -reach; x <= crossings + reach; x++) {
    world.payload(square(x, reach).filter(([cx]) => cx === x));
  }

  const join = crossInto(0, [
    step("push", 0, payload(square(0, push_radius))),
    step("query", 0, payload(square(0, render_distance))),
  ]);
  const result: ISprintCrossing[] = [];
  for (let x = 1; x <= crossings; x++) {
    const column = (at: number, radius: number): [number, number][] =>
      square(at, radius).filter(([cx]) => cx === at);
    result.push(
      crossInto(x, [
        step("push", x, payload(column(x + push_radius, push_radius))),
        step("query", x, payload(column(x + render_distance, render_distance))),
        step("evict", x, () => {
          evictLoadedChunksOutside(x, 0, Math.max(render_distance, push_radius));
          return 0;
        }),
        step("sweep", x, () => {
          useBlocksStore.getState().rollbackExpiredBlockEdits();
          return 0;
        }),
      ]),
    );
  }
  clearWorldScopedStores();
  return { join, crossings: result };
}

export default simulateSprintStreaming;
