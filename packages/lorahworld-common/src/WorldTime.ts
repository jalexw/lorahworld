// WorldTime.ts
//
// Per-world clock math shared by the server (which broadcasts each world's
// time in `timeSync` events) and the client (which renders the day/night
// cycle from them). A world's clock starts at the world's persisted time
// epoch and advances with real time — even while the world is unloaded — so
// every world keeps its own time-of-day phase.
//
// Phase convention: 0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 = midnight.
// A brand new world (epoch = creation time) therefore wakes up at sunrise.
//
// An admin may override a world's time (the `setTime` command). Rather than
// rewriting the world's original epoch, the override is recorded as "the world
// read phase P at time T" and the clock is rebased onto it — see
// {@link resolveWorldTimeEpochMs}. The clock keeps ticking from there, so a
// world whose time was set to noon is at dusk a while later.

export const SUNRISE_PHASE = 0 as const satisfies number;
export const NOON_PHASE = 0.25 as const satisfies number;
export const SUNSET_PHASE = 0.5 as const satisfies number;
export const MIDNIGHT_PHASE = 0.75 as const satisfies number;

/**
 * The slice of {@link LorahworldServerConfig} a world day length derives
 * from, widened to plain numbers so callers are not tied to the config's
 * literal types.
 */
export interface IWorldDayLengthConfig {
  tickrate: number;
  ticks_per_game_day: number;
}

/** Real milliseconds for one in-game day to pass in a world. */
export function getWorldDayLengthMs(config: IWorldDayLengthConfig): number {
  const { tickrate, ticks_per_game_day } = config;
  if (!(tickrate > 0) || !(ticks_per_game_day > 0)) {
    throw new RangeError(
      "Both 'tickrate' and 'ticks_per_game_day' must be positive to derive a world day length!",
    );
  }
  return (ticks_per_game_day / tickrate) * 1000;
}

/**
 * Fraction of the current in-game day elapsed, in [0, 1).
 *
 * @param world_time_ms Milliseconds elapsed on the world's clock (since its epoch).
 * @param day_length_ms Real milliseconds per in-game day (see {@link getWorldDayLengthMs}).
 */
export function getWorldTimeOfDayPhase(
  world_time_ms: number,
  day_length_ms: number,
): number {
  if (!Number.isFinite(world_time_ms)) {
    throw new RangeError("'world_time_ms' must be a finite number!");
  }
  if (!(day_length_ms > 0) || !Number.isFinite(day_length_ms)) {
    throw new RangeError("'day_length_ms' must be a positive finite number!");
  }
  const phase: number = (world_time_ms / day_length_ms) % 1;
  return phase < 0 ? phase + 1 : phase;
}

/**
 * Wrap any daylight cycle value into the [0, 1) phase range (a phase of 1 is
 * the same time of day as 0, and negatives wrap backwards through the day).
 */
export function normalizeDaylightCyclePhase(daylight_cycle: number): number {
  if (!Number.isFinite(daylight_cycle)) {
    throw new RangeError("'daylight_cycle' must be a finite number!");
  }
  const phase: number = daylight_cycle % 1;
  return phase < 0 ? phase + 1 : phase;
}

/**
 * A manual override of a world's time: the world read exactly `phase` at
 * `applied_at_ms` (a Unix timestamp in ms) and keeps advancing in real time
 * from there.
 */
export interface IWorldTimeOverride {
  phase: number;
  applied_at_ms: number;
}

/**
 * The clock epoch a world needs for its time of day to read exactly `phase` at
 * the instant `at_ms`. This is how a `setTime` command is stored as a clock
 * rebase instead of a one-off jump.
 */
export function getWorldTimeEpochMsForPhase(opts: {
  phase: number;
  at_ms: number;
  day_length_ms: number;
}): number {
  const { at_ms, day_length_ms } = opts;
  if (!Number.isFinite(at_ms)) {
    throw new RangeError("'at_ms' must be a finite number!");
  }
  if (!(day_length_ms > 0) || !Number.isFinite(day_length_ms)) {
    throw new RangeError("'day_length_ms' must be a positive finite number!");
  }
  return at_ms - normalizeDaylightCyclePhase(opts.phase) * day_length_ms;
}

/**
 * The epoch a world's clock actually runs from: the world's stored epoch,
 * unless its time has been manually overridden since, in which case the clock
 * is rebased onto that override.
 */
export function resolveWorldTimeEpochMs(opts: {
  time_epoch_ms: number;
  day_length_ms: number;
  time_override?: IWorldTimeOverride | null;
}): number {
  const { time_epoch_ms, day_length_ms, time_override } = opts;
  if (!Number.isFinite(time_epoch_ms)) {
    throw new RangeError("'time_epoch_ms' must be a finite number!");
  }
  if (!time_override) {
    return time_epoch_ms;
  }
  return getWorldTimeEpochMsForPhase({
    phase: time_override.phase,
    at_ms: time_override.applied_at_ms,
    day_length_ms,
  });
}

/**
 * The slice of a world definition its clock reads from: the stored epoch and
 * the last manual override, if any. (A full WorldDefinition satisfies this.)
 */
export interface IWorldClockSource {
  time_epoch_ms: number;
  time_override?: IWorldTimeOverride | null;
}

/**
 * Daylight cycle phase (0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 =
 * midnight) a world's clock reads at `now_ms`, honoring any manual time
 * override the world carries.
 */
export function getWorldDaylightCyclePhase(opts: {
  world: IWorldClockSource;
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

/**
 * Height of the sun above the horizon in [-1, 1]: 1 at noon, -1 at midnight,
 * and 0 exactly at sunrise and sunset.
 */
export function getSunHeight(phase: number): number {
  return Math.sin(2 * Math.PI * phase);
}

// Sun heights between which dawn/dusk blend from full night to full day. The
// window is symmetric around the horizon so daylight is exactly 0.5 at
// sunrise/sunset.
const TWILIGHT_START_SUN_HEIGHT = -0.2 as const satisfies number;
const TWILIGHT_END_SUN_HEIGHT = 0.2 as const satisfies number;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * How much daylight the world receives at a time-of-day phase, in [0, 1]:
 * 1 through the day, 0 through the night, blending smoothly through dawn and
 * dusk. Drives both the sky color and how bright the world lights are.
 */
export function getDaylightFactor(phase: number): number {
  return smoothstep(
    TWILIGHT_START_SUN_HEIGHT,
    TWILIGHT_END_SUN_HEIGHT,
    getSunHeight(phase),
  );
}
