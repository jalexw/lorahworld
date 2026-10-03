// bench-args.ts
//
// The walk benchmark's command line: `--name=value` flags, all optional.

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
  /** Write the full JSON report here too. */
  json_path: string | null;
}

export const DEFAULT_WALK_BENCHMARK_ARGS: IWalkBenchmarkArgs = {
  world_id: "perf-bench",
  explored_radius: 30,
  seconds: 60,
  speed: 10.4,
  players: 1,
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
      case "json":
        args.json_path = raw;
        break;
      default:
        throw new TypeError(`Unknown flag '--${name}'`);
    }
  }
  return args;
}
