// bench-args.ts
//
// The walk benchmark's command line: `--name=value` flags, all optional.

import { DEFAULT_CHUNK_PRELOAD_BUDGET_MS } from "@/game-loop/preload-chunks";
import { DEFAULT_TERRAIN_QUERY_BUDGET_MS } from "@/game-loop/terrain-queries";

export interface IWalkBenchmarkArgs {
  /** World id (seeds the terrain). */
  world_id: string;
  /** Chunks already generated around spawn before the walk, as a radius (a long-lived world). */
  explored_radius: number;
  /** Seconds of game time to simulate. */
  seconds: number;
  /** Walking speed in m/s (sprinting is 6.5 × 1.6 = 10.4). */
  speed: number;
  /** Players, each walking a straight line out from spawn on its own heading. */
  players: number;
  /** Spare tick time spent preloading chunks (the game loop's default; 0 = off). */
  preload_ms: number;
  /**
   * Each player's client render distance in chunks: past the server's push
   * radius it queries the rest of its square (0 = the push radius, no
   * queries — the game's default render distance).
   */
  query_radius: number;
  /** Overrides the config's client_max_render_distance (the query cap). */
  max_render_distance: number | null;
  /** Tick time spent answering queries (the game loop's default; 0 = one chunk a tick). */
  query_budget_ms: number;
  /** Write the full JSON report here too. */
  json_path: string | null;
}

export const DEFAULT_WALK_BENCHMARK_ARGS: IWalkBenchmarkArgs = {
  world_id: "perf-bench",
  explored_radius: 30,
  seconds: 60,
  speed: 10.4,
  players: 1,
  preload_ms: DEFAULT_CHUNK_PRELOAD_BUDGET_MS,
  query_radius: 0,
  max_render_distance: null,
  query_budget_ms: DEFAULT_TERRAIN_QUERY_BUDGET_MS,
  json_path: null,
};

function positiveNumber(name: string, raw: string, allowZero = false): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0 || (!allowZero && value === 0)) {
    throw new TypeError(`--${name} must be a ${allowZero ? "non-negative" : "positive"} number (got '${raw}')`);
  }
  return value;
}

export function parseWalkBenchmarkArgs(argv: readonly string[]): IWalkBenchmarkArgs {
  const args: IWalkBenchmarkArgs = { ...DEFAULT_WALK_BENCHMARK_ARGS };
  for (const arg of argv) {
    const match = /^--([a-z-]+)=(.*)$/.exec(arg);
    if (!match) {
      throw new TypeError(`Unrecognized argument '${arg}' (expected --name=value)`);
    }
    const [, name, raw] = match as unknown as [string, string, string];
    switch (name) {
      case "world":
        args.world_id = raw;
        break;
      case "explored":
        args.explored_radius = Math.floor(positiveNumber(name, raw, true));
        break;
      case "seconds":
        args.seconds = positiveNumber(name, raw);
        break;
      case "speed":
        args.speed = positiveNumber(name, raw, true);
        break;
      case "players":
        args.players = Math.max(1, Math.floor(positiveNumber(name, raw)));
        break;
      case "preload":
        args.preload_ms = positiveNumber(name, raw, true);
        break;
      case "query-radius":
        args.query_radius = Math.floor(positiveNumber(name, raw, true));
        break;
      case "max-render-distance":
        args.max_render_distance = Math.floor(positiveNumber(name, raw));
        break;
      case "query-budget":
        args.query_budget_ms = positiveNumber(name, raw, true);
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
