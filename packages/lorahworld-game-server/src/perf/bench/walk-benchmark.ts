// walk-benchmark.ts
//
// Reproduces "walking around" against the real game tick, in process, and
// prints the same performance report a world worker sends: players walk
// straight out from spawn across an already explored world (generated up
// front) and on into fresh terrain, while the TickProfiler attributes every
// tick. Ticks run back to back (not paced at 40 Hz), so the report's
// tick-time numbers are what matter, not its pace. Terrain payloads are
// measured after each tick: their size on the wire and how long the main
// thread would spend encoding each one.
//
// With --query-radius each player's client streams at that render distance
// (bench-client.ts): it queries its whole square on spawn and the missing
// column on every crossing, and the report says how long its square took to
// fill and how many chunks it lacked at worst while walking.
//
//   bun run perf:walk -- --explored=30 --seconds=60 --players=1 --speed=10.4
//   bun run perf:walk -- --explored=0 --preload=0 --json=report.json
//   bun run perf:walk -- --query-radius=14
//   bun run perf:walk -- --query-radius=24 --max-render-distance=24

import gameTick from "@/game-loop/game-tick";
import ServerConfigLoader from "@/tests/test-config";
import { PHYSICS_FIXED_TIMESTEP } from "@lorahworld/common/physics";
import { formatWorldPerfReport, setPerfSink, type WorldPerfReport } from "@lorahworld/common/Perf";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { TGameTickInput } from "@/game-loop/TGameTickEvaluator";
import type { StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";
import { heldInput } from "@/tests/test-world-harness";
import { TickProfiler } from "../TickProfiler";
import { summarizeDurations } from "../duration-summary";
import { worldPerfContextOf } from "../world-perf-context";
import { parseWalkBenchmarkArgs } from "./bench-args";
import { createBenchBroadcaster } from "./bench-broadcaster";
import { BenchClients } from "./bench-client";
import { measureTerrainPayload } from "./bench-payload";
import { TerrainQueryQueue } from "@/game-loop/terrain-queries";
import { BENCH_TERRAIN_GENERATOR, benchJoinRequest, createBenchState, preExploreWorld } from "./walk-world";

const args = parseWalkBenchmarkArgs(process.argv.slice(2));
const loadedConfig = ServerConfigLoader.load();
const config = {
  ...loadedConfig,
  client_max_render_distance: args.max_render_distance ?? loadedConfig.client_max_render_distance,
};
const silent = { log() {}, verbose() {}, warn() {}, error: console.error };
const bench = createBenchBroadcaster();

let state: ILorahworldServerGameState = createBenchState(args.world_id);
const preExploreMs: number = preExploreWorld(state, config, args.explored_radius);
const joins = Array.from({ length: args.players }, (_, i) => benchJoinRequest(i));
const headings: number[] = joins.map((_, i) => (2 * Math.PI * i) / joins.length);
const clients = new BenchClients(
  args.query_radius > config.chunk_render_distance
    ? joins.map((join) => ({
        uid: join.uid,
        world_id: args.world_id,
        query_radius: args.query_radius,
        push_radius: config.chunk_render_distance,
        chunk_size: config.chunk_size,
      }))
    : [],
);
const owedTerrain = new TerrainQueryQueue();
let walking = false;

function runTick(inputs: readonly TGameTickInput[], terrain_queries: readonly StampedQueryTerrainRequest[] = []): void {
  state = gameTick({
    state,
    inputs,
    terrain_queries,
    terrain_query_queue: owedTerrain,
    terrain_query_budget_ms: args.query_budget_ms,
    server_config: config,
    world_id: args.world_id,
    world_time_epoch_ms: Date.now(),
    terrain_generator: BENCH_TERRAIN_GENERATOR,
    broadcaster: bench.broadcaster,
    logger: silent,
    chunk_preload_budget_ms: walking ? args.preload_ms : 0,
    hooks: {
      // Step each player along their heading inside the tick (after the
      // tick noted which chunk they stood in), like walking — minus getting
      // stuck on the first tree
      onFinishProcessInputs: (tickState): void => {
        if (!walking) return;
        joins.forEach((join, i): void => {
          const movement = tickState.player_positions[join.uid];
          if (!movement) return;
          const step: number = args.speed / config.tickrate;
          const [x, y, z] = movement.position;
          movement.position = [x + step * Math.cos(headings[i]!), y + 0.05, z + step * Math.sin(headings[i]!)];
        });
      },
    },
  }).state;
}

// Join and spawn, unprofiled
runTick(joins);
for (let n = 0; n < 10 * config.respawn_time && joins.some((j) => !state.player_positions[j.uid]); n++) {
  runTick([]);
}
clients.deliver(bench.drainTerrainPayloads());

let report: WorldPerfReport | null = null;
const profiler = new TickProfiler({
  world_id: args.world_id,
  tickrate: config.tickrate,
  window_ms: Number.POSITIVE_INFINITY,
  now: () => performance.now(),
  wallClock: Date.now,
  onReport: (r) => (report = r),
  maxSpans: 40,
  maxHeavyTicks: 5,
});
setPerfSink(profiler);
walking = true;

const payloadBytes: number[] = [];
const encodeMs: number[] = [];
const stepsPerTick: number = 1 / (config.tickrate * PHYSICS_FIXED_TIMESTEP);
let sequence = 0;
let queries: StampedQueryTerrainRequest[] = clients.queries(state);
// Ticks until every client's square first filled, then the worst gap after
let fillTicks: number | null = clients.size > 0 ? null : 0;
let mostMissingAfterFill = 0;
for (let n = 0; n < Math.round(args.seconds * config.tickrate); n++) {
  const tick: number = state.server_tick;
  const steps: number = Math.round((tick + 1) * stepsPerTick) - Math.round(tick * stepsPerTick);
  const inputs = joins.flatMap((join) =>
    Array.from({ length: steps }, () => heldInput(join.uid, sequence++, { moveRight: false })),
  );
  profiler.beginTick(tick);
  const tickQueries = queries;
  profiler.measure("tick", () => runTick(inputs, tickQueries));
  profiler.endTick(() => worldPerfContextOf(state));
  const payloads = bench.drainTerrainPayloads();
  for (const { packed } of payloads) {
    const measured = measureTerrainPayload(packed);
    payloadBytes.push(measured.bytes);
    encodeMs.push(measured.encode_ms);
  }
  clients.deliver(payloads);
  queries = clients.queries(state);
  const missing: number = clients.mostChunksMissing(state);
  if (fillTicks === null) {
    if (missing === 0) fillTicks = n + 1;
  } else {
    mostMissingAfterFill = Math.max(mostMissingAfterFill, missing);
  }
}
profiler.flush(worldPerfContextOf(state));
setPerfSink(null);

const kb = (bytes: number): string => `${(bytes / 1024).toFixed(0)} KB`;
const sizes = summarizeDurations(payloadBytes);
const encodes = summarizeDurations(encodeMs);
console.log(
  `walk benchmark: ${args.players} player(s) at ${args.speed} m/s for ${args.seconds}s of game time, preloading ${args.preload_ms} ms/tick, ` +
    `answering queries ${args.query_budget_ms} ms/tick, ` +
    `client render distance ${Math.max(args.query_radius, config.chunk_render_distance)} (server cap ${config.client_max_render_distance}), ` +
    `world pre-explored to radius ${args.explored_radius} (${(2 * args.explored_radius + 1) ** 2} chunks, generated in ${preExploreMs.toFixed(0)} ms)`,
);
for (const line of formatWorldPerfReport(report!, { maxSpans: 14, maxHeavyTicks: 5 })) {
  console.log(line);
}
console.log(
  `terrain payloads: ${sizes.count} sent, size p50 ${kb(sizes.p50_ms)} / max ${kb(sizes.max_ms)}, ` +
    `${(payloadBytes.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB total; ` +
    `main-thread encode p50 ${encodes.p50_ms.toFixed(1)} / max ${encodes.max_ms.toFixed(1)} ms each`,
);
if (clients.size > 0) {
  console.log(
    fillTicks === null
      ? `client squares never filled (${clients.mostChunksMissing(state)} chunks still missing at the end)`
      : `client squares filled after ${fillTicks} tick(s) (${((fillTicks * 1000) / config.tickrate).toFixed(0)} ms); ` +
          `at most ${mostMissingAfterFill} chunk(s) missing while walking after that`,
  );
}
if (args.json_path) {
  await Bun.write(args.json_path, JSON.stringify({ args, report, payload_bytes: sizes, payload_encode_ms: encodes, fill_ticks: fillTicks, most_missing_after_fill: mostMissingAfterFill }, null, 2));
  console.log(`full report written to ${args.json_path}`);
}
