// shutdown-config.ts
//
// How the server keeps its players' progress through a restart:
//
// - `AUTOSAVE_INTERVAL_SECONDS`: how often every running world saves the
//   state of the players in it whose state changed (inventory, stats, gear,
//   skills, vitals, where they stand). Players are saved anyway as they
//   leave a world and as the server shuts down gracefully; the autosave
//   bounds what a crash can lose. 0 turns it off.
// - `SHUTDOWN_TIMEOUT_SECONDS`: how long a graceful shutdown (SIGTERM /
//   SIGINT: tell the players, stop every world saving everyone in it,
//   flush the writes) may take before the process exits anyway. Keep it
//   under the container's stop grace period (`stop_grace_period` in
//   docker-compose.yml, 30 s), past which Docker kills the process.

import { DEFAULT_PLAYER_AUTOSAVE_INTERVAL_MS } from "@lorahworld/game-server/world/player-autosave-timer";

export const DEFAULT_AUTOSAVE_INTERVAL_SECONDS: number = DEFAULT_PLAYER_AUTOSAVE_INTERVAL_MS / 1000;
const MAX_AUTOSAVE_INTERVAL_SECONDS = 3_600 as const satisfies number;

export const DEFAULT_SHUTDOWN_TIMEOUT_SECONDS = 20 as const satisfies number;
const MIN_SHUTDOWN_TIMEOUT_SECONDS = 1 as const satisfies number;
const MAX_SHUTDOWN_TIMEOUT_SECONDS = 600 as const satisfies number;

/** A whole number of seconds within [min, max] from the environment, or the default when unset. */
function parseWholeSeconds(opts: {
  name: string;
  raw: string | undefined;
  default_seconds: number;
  min: number;
  max: number;
}): number {
  const value: string | undefined = opts.raw?.trim();
  if (!value) {
    return opts.default_seconds;
  }
  const parsed: number = Number(value);
  if (!Number.isInteger(parsed) || parsed < opts.min || parsed > opts.max) {
    throw new TypeError(
      `Environment variable '${opts.name}' must be a whole number of seconds between ${opts.min} and ${opts.max}!`,
    );
  }
  return parsed;
}

/** Pure: milliseconds between autosaves (`AUTOSAVE_INTERVAL_SECONDS`; 0 = off). */
export function parseAutosaveIntervalMs(raw: string | undefined): number {
  return (
    parseWholeSeconds({
      name: "AUTOSAVE_INTERVAL_SECONDS",
      raw,
      default_seconds: DEFAULT_AUTOSAVE_INTERVAL_SECONDS,
      min: 0,
      max: MAX_AUTOSAVE_INTERVAL_SECONDS,
    }) * 1000
  );
}

/** Pure: how long a graceful shutdown may take, in milliseconds (`SHUTDOWN_TIMEOUT_SECONDS`). */
export function parseShutdownTimeoutMs(raw: string | undefined): number {
  return (
    parseWholeSeconds({
      name: "SHUTDOWN_TIMEOUT_SECONDS",
      raw,
      default_seconds: DEFAULT_SHUTDOWN_TIMEOUT_SECONDS,
      min: MIN_SHUTDOWN_TIMEOUT_SECONDS,
      max: MAX_SHUTDOWN_TIMEOUT_SECONDS,
    }) * 1000
  );
}
