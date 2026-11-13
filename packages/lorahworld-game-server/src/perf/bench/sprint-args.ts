// sprint-args.ts
//
// The sprint benchmark's command line: `--name=value` flags, all optional.

import { DEFAULT_CHUNK_PRELOAD_BUDGET_MS } from "@/game-loop/preload-chunks";
import { DEFAULT_TERRAIN_QUERY_BUDGET_MS } from "@/game-loop/terrain-queries";

export interface ISprintBenchmarkArgs {
  /** Seconds of game time spent holding sprint. */
  seconds: number;
  /** Chunks generated around spawn before the run, as a radius (a long-lived world). */
  explored_radius: number;
  /** The client's render distance (0 = the push radius: no queries). */
  query_radius: number;
  /** Overrides the config's client_max_render_distance (the query cap). */
  max_render_distance: number | null;
  /** Spare tick time spent preloading chunks (the game loop's default). */
  preload_ms: number;
  /** Tick time spent answering queries (the game loop's default). */
  query_budget_ms: number;
  json_path: string | null;
}

export const DEFAULT_SPRINT_BENCHMARK_ARGS: ISprintBenchmarkArgs = {
  seconds: 30,
  explored_radius: 0,
  query_radius: 0,
  max_render_distance: null,
  preload_ms: DEFAULT_CHUNK_PRELOAD_BUDGET_MS,
  query_budget_ms: DEFAULT_TERRAIN_QUERY_BUDGET_MS,
  json_path: null,
};

function count(name: string, raw: string): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    throw new TypeError(`--${name} must be a non-negative number (got '${raw}')`);
  }
  return value;
}

export function parseSprintBenchmarkArgs(argv: readonly string[]): ISprintBenchmarkArgs {
  const args: ISprintBenchmarkArgs = { ...DEFAULT_SPRINT_BENCHMARK_ARGS };
  for (const arg of argv) {
    const match = /^--([a-z-]+)=(.*)$/.exec(arg);
    if (!match) {
      throw new TypeError(`Unrecognized argument '${arg}' (expected --name=value)`);
    }
    const [, name, raw] = match as unknown as [string, string, string];
    switch (name) {
      case "seconds":
        args.seconds = Math.max(1, count(name, raw));
        break;
      case "explored":
        args.explored_radius = Math.floor(count(name, raw));
        break;
      case "query-radius":
        args.query_radius = Math.floor(count(name, raw));
        break;
      case "max-render-distance":
        args.max_render_distance = Math.max(1, Math.floor(count(name, raw)));
        break;
      case "preload":
        args.preload_ms = count(name, raw);
        break;
      case "query-budget":
        args.query_budget_ms = count(name, raw);
        break;
      case "json":
        args.json_path = raw;
        break;
      default:
        throw new TypeError(`Unknown flag '--${name}'`);
    }
  }
  return args;
}
