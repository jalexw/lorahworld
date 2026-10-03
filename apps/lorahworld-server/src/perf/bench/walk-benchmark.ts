// walk-benchmark.ts
//
// Reproduces "walking around" against the real game tick, in process, and
// prints the same performance report a world worker sends: players walk
// straight out from spawn across an already explored world (generated up
// front) and on into fresh terrain, while the TickProfiler attributes every
// tick. Ticks run back to back (not paced at 40 Hz), so the report's
// tick-time numbers are what matter, not its pace. Terrain payloads are
// measured after each tick: their JSON size and how long the main thread
// would spend encoding each one.
//
//   bun run perf:walk -- --explored=30 --seconds=60 --players=1 --speed=10.4
//   bun run perf:walk -- --explored=0 --preload=0 --json=report.json

import gameTick from "@/game-loop/game-tick";
import ServerConfigLoader from "@/utils/config";
import { PHYSICS_FIXED_TIMESTEP } from "@lorahworld/common/physics";
import { formatWorldPerfReport, setPerfSink, type WorldPerfReport } from "@lorahworld/common/Perf";
import type { ILorahworldServerGameState } from "@lorahworld/common/GameState";
import type { TGameTickInput } from "@/game-loop/TGameTickEvaluator";
import { heldInput } from "@/tests/test-world-harness";
import { TickProfiler } from "../TickProfiler";
import { summarizeDurations } from "../duration-summary";
import { worldPerfContextOf } from "../world-perf-context";
import { parseWalkBenchmarkArgs } from "./bench-args";
import { createBenchBroadcaster } from "./bench-broadcaster";
import { BENCH_TERRAIN_GENERATOR, benchJoinRequest, createBenchState, preExploreWorld } from "./walk-world";

const args = parseWalkBenchmarkArgs(process.argv.slice(2));
const config = ServerConfigLoader.load();
const silent = { log() {}, verbose() {}, warn() {}, error: console.error };
const bench = createBenchBroadcaster();

let state: ILorahworldServerGameState = createBenchState(args.world_id);
const preExploreMs: number = preExploreWorld(state, config, args.explored_radius);
const joins = Array.from({ length: args.players }, (_, i) => benchJoinRequest(i));
const headings: number[] = joins.map((_, i) => (2 * Math.PI * i) / joins.length);
let walking = false;

function runTick(inputs: readonly TGameTickInput[]): void {
  state = gameTick({
    state,
    inputs,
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
bench.drainTerrainPayloads();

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
for (let n = 0; n < Math.round(args.seconds * config.tickrate); n++) {
  const tick: number = state.server_tick;
  const steps: number = Math.round((tick + 1) * stepsPerTick) - Math.round(tick * stepsPerTick);
  const inputs = joins.flatMap((join) =>
    Array.from({ length: steps }, () => heldInput(join.uid, sequence++, { moveRight: false })),
  );
  profiler.beginTick(tick);
  profiler.measure("tick", () => runTick(inputs));
  profiler.endTick(() => worldPerfContextOf(state));
  for (const payload of bench.drainTerrainPayloads()) {
    const started: number = performance.now();
    payloadBytes.push(JSON.stringify(payload).length);
    encodeMs.push(performance.now() - started);
  }
}
profiler.flush(worldPerfContextOf(state));
setPerfSink(null);

const kb = (bytes: number): string => `${(bytes / 1024).toFixed(0)} KB`;
const sizes = summarizeDurations(payloadBytes);
const encodes = summarizeDurations(encodeMs);
console.log(
  `walk benchmark: ${args.players} player(s) at ${args.speed} m/s for ${args.seconds}s of game time, preloading ${args.preload_ms} ms/tick, ` +
    `world pre-explored to radius ${args.explored_radius} (${(2 * args.explored_radius + 1) ** 2} chunks, generated in ${preExploreMs.toFixed(0)} ms)`,
);
for (const line of formatWorldPerfReport(report!, { maxSpans: 14, maxHeavyTicks: 5 })) {
  console.log(line);
}
console.log(
  `terrain payloads: ${sizes.count} sent, size p50 ${kb(sizes.p50_ms)} / max ${kb(sizes.max_ms)}, ` +
    `${(payloadBytes.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB total; ` +
    `main-thread JSON encode p50 ${encodes.p50_ms.toFixed(1)} / max ${encodes.max_ms.toFixed(1)} ms each`,
);
if (args.json_path) {
  await Bun.write(args.json_path, JSON.stringify({ args, report, payload_bytes: sizes, payload_encode_ms: encodes }, null, 2));
  console.log(`full report written to ${args.json_path}`);
}
