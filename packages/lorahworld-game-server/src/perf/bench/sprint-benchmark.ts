// sprint-benchmark.ts
//
// The walk benchmark's sibling for sprinting: one player holds sprint
// through a generated world against the real game tick — real sprint
// inputs through the real physics, stamina running dry and recovering, a
// steering bot hopping and turning round what stops it — with a client
// predicting beside it from only what it was streamed
// (tests/sprint-session/), while the TickProfiler attributes every tick.
// It reports what the walk benchmark does (tick times and spans, payload
// sizes and encode time, how long a client streaming past the push radius
// took to fill its square) plus how the sprint went: distance, borders
// crossed, the worst prediction error the client saw. Ticks run back to
// back, so read the tick times, not the tick rate.
//
//   bun run perf:sprint
//   bun run perf:sprint -- --seconds=60 --explored=30
//   bun run perf:sprint -- --query-radius=14 --json=sprint.json

import ServerConfigLoader from "@/tests/test-config";
import { formatWorldPerfReport, setPerfSink, type WorldPerfReport } from "@lorahworld/common/Perf";
import type { StampedQueryTerrainRequest } from "@lorahworld/common/Terrain";
import { TerrainQueryQueue } from "@/game-loop/terrain-queries";
import { startSprintSession } from "@/tests/sprint-session/sprint-session";
import { TickProfiler } from "../TickProfiler";
import { summarizeDurations } from "../duration-summary";
import { worldPerfContextOf } from "../world-perf-context";
import { parseSprintBenchmarkArgs } from "./sprint-args";
import { createBenchBroadcaster } from "./bench-broadcaster";
import { BenchClients } from "./bench-client";
import { measureTerrainPayload } from "./bench-payload";
import { preExploreWorld } from "./walk-world";

const args = parseSprintBenchmarkArgs(process.argv.slice(2));
const loadedConfig = ServerConfigLoader.load();
const config = {
  ...loadedConfig,
  client_max_render_distance: args.max_render_distance ?? loadedConfig.client_max_render_distance,
};
const bench = createBenchBroadcaster();
let preExploreMs = 0;
const session = startSprintSession({
  broadcaster: bench.broadcaster,
  tick_options: { server_config: config },
  setup: (state) => {
    preExploreMs = preExploreWorld(state, config, args.explored_radius);
  },
});
const clients = new BenchClients(
  args.query_radius > config.chunk_render_distance
    ? [
        {
          uid: session.uid,
          world_id: session.state.world,
          query_radius: args.query_radius,
          push_radius: config.chunk_render_distance,
          chunk_size: config.chunk_size,
        },
      ]
    : [],
);
clients.deliver(bench.drainTerrainPayloads());

let report: WorldPerfReport | null = null;
const profiler = new TickProfiler({
  world_id: session.state.world,
  tickrate: config.tickrate,
  window_ms: Number.POSITIVE_INFINITY,
  now: () => performance.now(),
  wallClock: Date.now,
  onReport: (r) => (report = r),
  maxSpans: 40,
  maxHeavyTicks: 5,
});
setPerfSink(profiler);

const owedTerrain = new TerrainQueryQueue();
const payloadBytes: number[] = [];
const encodeMs: number[] = [];
let queries: StampedQueryTerrainRequest[] = clients.queries(session.state);
let fillTicks: number | null = clients.size > 0 ? null : 0;
let mostMissingAfterFill = 0;
for (let n = 0; n < Math.round(args.seconds * config.tickrate); n++) {
  const tickQueries = queries;
  profiler.beginTick(session.state.server_tick);
  profiler.measure("tick", () =>
    session.tick({
      terrain_queries: tickQueries,
      terrain_query_queue: owedTerrain,
      terrain_query_budget_ms: args.query_budget_ms,
      chunk_preload_budget_ms: args.preload_ms,
    }),
  );
  profiler.endTick(() => worldPerfContextOf(session.state));
  const payloads = bench.drainTerrainPayloads();
  for (const { packed } of payloads) {
    const measured = measureTerrainPayload(packed);
    payloadBytes.push(measured.bytes);
    encodeMs.push(measured.encode_ms);
  }
  clients.deliver(payloads);
  queries = clients.queries(session.state);
  const missing: number = clients.mostChunksMissing(session.state);
  if (fillTicks === null) {
    if (missing === 0) fillTicks = n + 1;
  } else {
    mostMissingAfterFill = Math.max(mostMissingAfterFill, missing);
  }
}
profiler.flush(worldPerfContextOf(session.state));
setPerfSink(null);

const { record } = session;
const kb = (bytes: number): string => `${(bytes / 1024).toFixed(0)} KB`;
const sizes = summarizeDurations(payloadBytes);
const encodes = summarizeDurations(encodeMs);
console.log(
  `sprint benchmark: ${args.seconds}s of game time holding sprint, preloading ${args.preload_ms} ms/tick, ` +
    `answering queries ${args.query_budget_ms} ms/tick, ` +
    `client render distance ${Math.max(args.query_radius, config.chunk_render_distance)} (server cap ${config.client_max_render_distance}), ` +
    `world pre-explored to radius ${args.explored_radius} (generated in ${preExploreMs.toFixed(0)} ms)`,
);
console.log(
  `sprint: ${record.path_length.toFixed(0)} m walked (${(record.path_length / args.seconds).toFixed(1)} m/s), ` +
    `${record.crossings} chunk borders crossed, sprinting ${((100 * record.sprinting_ticks) / record.ticks).toFixed(0)}% of ticks` +
    `${record.exhausted ? ", ran dry and recovered" : ""}; ` +
    `worst client misprediction ${record.worst_misprediction.toExponential(1)} m, ` +
    `most chunks missing near the player ${record.most_missing_chunks}`,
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
      ? `client square never filled (${clients.mostChunksMissing(session.state)} chunks still missing at the end)`
      : `client square filled after ${fillTicks} tick(s); at most ${mostMissingAfterFill} chunk(s) missing while sprinting after that`,
  );
}
if (args.json_path) {
  const { onTick: _onTick, onSkills: _onSkills, ...sprint } = record;
  await Bun.write(args.json_path, JSON.stringify({ args, sprint, report, payload_bytes: sizes, payload_encode_ms: encodes, fill_ticks: fillTicks, most_missing_after_fill: mostMissingAfterFill }, null, 2));
  console.log(`full report written to ${args.json_path}`);
}
