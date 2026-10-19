// perf-sprint-streaming.ts
//
// What sprinting through the world costs the client's main thread, chunk
// border by chunk border: a player streams a generated biome_v2 world into
// the real stores and crosses a chunk border eastward again and again,
// and every consumer the game re-runs on a store change is timed (see
// src/game/world-session/sprint-streaming/). Rendering is not included —
// uploading the new geometry and drawing it is the GPU's share.
//
//   bun run perf:sprint                       render distances 5 and 14
//   bun run perf:sprint -- --render-distance=14 --crossings=40
//   bun run perf:sprint -- --json=report.json
//
// Chrome runs V8, Bun runs JavaScriptCore; for browser-like numbers run the
// same script under Node: `bun run perf:sprint:node`.

import { simulateSprintStreaming, type ISprintCrossing } from "@/game/world-session/sprint-streaming";

function flag(name: string): string | undefined {
  const match = process.argv.find((arg) => arg.startsWith(`--${name}=`));
  return match?.slice(name.length + 3);
}

const renderDistances: number[] = flag("render-distance")
  ? [Number(flag("render-distance"))]
  : [5, 14];
const crossings = Number(flag("crossings") ?? 24);
const jsonPath: string | undefined = flag("json");

function percentile(values: readonly number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 0;
}

function summarize(label: string, values: readonly number[]): string {
  return `${label} p50 ${percentile(values, 0.5).toFixed(2)} / p95 ${percentile(values, 0.95).toFixed(2)} / max ${Math.max(...values).toFixed(2)} ms`;
}

const report: Record<string, unknown> = {};
for (const render_distance of renderDistances) {
  const { join, crossings: crossed } = simulateSprintStreaming({ render_distance, crossings });
  // The first crossings stream in before anything is evicted; judge the
  // steady state, where every crossing brings a column and drops one
  const steady: ISprintCrossing[] = crossed.slice(Math.min(crossed.length - 1, render_distance));
  const last = crossed[crossed.length - 1]!;
  console.log(
    `render distance ${render_distance}: ${crossed.length} crossings, ${last.chunks_held} chunks / ${last.blocks_held} blocks held; join ${join.total_ms.toFixed(0)} ms`,
  );
  console.log(`  ${summarize("per crossing", steady.map((c) => c.total_ms))}`);
  const byPart = new Map<string, number[]>();
  for (const crossing of steady) {
    const parts = new Map<string, number>();
    for (const step of crossing.steps) {
      parts.set(`${step.kind}.apply`, (parts.get(`${step.kind}.apply`) ?? 0) + step.apply_ms);
      for (const [consumer, ms] of Object.entries(step.consumers.ms)) {
        parts.set(consumer, (parts.get(consumer) ?? 0) + ms);
      }
    }
    parts.set("regionMeshes", crossing.regions.total_ms);
    parts.set("minimap (idle)", crossing.idle_ms);
    for (const [part, ms] of parts) {
      byPart.set(part, [...(byPart.get(part) ?? []), ms]);
    }
  }
  for (const [part, values] of [...byPart].sort((a, b) => percentile(b[1], 0.5) - percentile(a[1], 0.5))) {
    console.log(`    ${part.padEnd(16)} ${summarize("", values)}`);
  }
  const counts = steady.map((c) => c.steps.reduce(
    (sum, s) => ({
      written: sum.written + s.consumers.instances_written,
      moved: sum.moved + s.consumers.instances_moved,
      indexed: sum.indexed + s.consumers.chunks_indexed,
      regions: sum.regions + s.consumers.regions_changed,
    }),
    { written: 0, moved: 0, indexed: 0, regions: 0 },
  ));
  console.log(
    `  per crossing: ${percentile(counts.map((c) => c.indexed), 0.5)} chunks indexed for collision, ` +
      `${percentile(counts.map((c) => c.written), 0.5)} instances written, ${percentile(counts.map((c) => c.moved), 0.5)} moved, ` +
      `${percentile(counts.map((c) => c.regions), 0.5)} terrain region changes, ` +
      `${percentile(steady.map((c) => c.regions.rebuilt), 0.5)} regions rebuilt over ` +
      `${percentile(steady.map((c) => c.regions.frames), 0.5)} frames (medians)`,
  );
  console.log(`  ${summarize("worst frame of region merging", steady.map((c) => c.regions.worst_frame_ms))}`);
  report[`render_distance_${render_distance}`] = { join, crossings: crossed };
}
if (jsonPath) {
  await Bun.write(jsonPath, JSON.stringify(report, null, 2));
  console.log(`full report written to ${jsonPath}`);
}
