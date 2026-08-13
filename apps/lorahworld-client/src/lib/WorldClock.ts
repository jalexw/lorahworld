// WorldClock.ts
//
// Reads a world's clock for display outside the 3D scene (e.g. the admin
// worlds page): what daylight cycle phase is this world at right now, and how
// should a phase be printed for a human? The math is the shared WorldTime
// helpers; this module only composes them over a world definition.

import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import {
  getWorldDayLengthMs,
  getWorldTimeOfDayPhase,
  normalizeDaylightCyclePhase,
  resolveWorldTimeEpochMs,
  type IWorldDayLengthConfig,
} from "@lorahworld/common/WorldTime";

/**
 * Daylight cycle phase (0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 =
 * midnight) a world's clock reads at `now_ms`, honoring any manual time
 * override the world carries.
 */
export function getWorldDaylightCyclePhase(opts: {
  world: WorldDefinition;
  config: IWorldDayLengthConfig;
  now_ms: number;
}): number {
  const day_length_ms: number = getWorldDayLengthMs(opts.config);
  const epoch_ms: number = resolveWorldTimeEpochMs({
    time_epoch_ms: opts.world.time_epoch_ms,
    day_length_ms,
    time_override: opts.world.time_override,
  });
  return getWorldTimeOfDayPhase(opts.now_ms - epoch_ms, day_length_ms);
}

const MINUTES_PER_DAY = 1440 as const satisfies number;
/** Phase 0 is sunrise (06:00 = 360 minutes) on the in-game wall clock. */
const SUNRISE_CLOCK_OFFSET_MINUTES = 360 as const satisfies number;

/**
 * Print a daylight cycle phase as an in-game "HH:MM" wall clock reading,
 * anchored so the named phases land on intuitive times: sunrise = 06:00,
 * noon = 12:00, sunset = 18:00, midnight = 00:00.
 */
export function formatDaylightCycleClock(daylight_cycle: number): string {
  const phase: number = normalizeDaylightCyclePhase(daylight_cycle);
  const minutes: number = Math.floor(
    (phase * MINUTES_PER_DAY + SUNRISE_CLOCK_OFFSET_MINUTES) % MINUTES_PER_DAY,
  );
  const hh: string = Math.floor(minutes / 60)
    .toString()
    .padStart(2, "0");
  const mm: string = (minutes % 60).toString().padStart(2, "0");
  return `${hh}:${mm}`;
}
