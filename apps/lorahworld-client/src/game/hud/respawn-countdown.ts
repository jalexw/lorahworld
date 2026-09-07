// respawn-countdown.ts
//
// The pure math behind the death overlay's respawn timer. The server
// schedules a dead player's respawn for a future tick and announces it every
// tick (`playerSpawnScheduled`, kept in usePlayerSpawnDetailsStore); the
// per-tick `playerStateUpdated` broadcast carries the current server tick.
// The countdown is the gap between the two, in real seconds at the server's
// tickrate.

export interface RespawnCountdownInput {
  /**
   * The tick the player's spawn is scheduled for, or null if no spawn has
   * been announced for them.
   */
  spawn_tick: number | null;
  /** The latest server tick the client has heard, or null before any. */
  server_tick: number | null;
  /** Server ticks per second, or null until the server config is known. */
  tickrate: number | null;
}

export interface RespawnCountdown {
  /**
   * Whether a respawn is scheduled for a future tick. False while the server
   * has yet to schedule one (a player who just died holds the spawn tick of
   * the life that ended, which is already in the past) and false once the
   * scheduled tick has arrived.
   */
  scheduled: boolean;
  /**
   * Whole seconds until the scheduled respawn, rounded up so the timer only
   * reads 0 once the tick has actually arrived; 0 when nothing is scheduled.
   */
  seconds_remaining: number;
}

/**
 * How long until a dead player's scheduled respawn.
 */
export function getRespawnCountdown({
  spawn_tick,
  server_tick,
  tickrate,
}: RespawnCountdownInput): RespawnCountdown {
  if (
    spawn_tick === null ||
    server_tick === null ||
    tickrate === null ||
    !(tickrate > 0) ||
    spawn_tick <= server_tick
  ) {
    return { scheduled: false, seconds_remaining: 0 };
  }
  const ticks_remaining: number = spawn_tick - server_tick;
  return {
    scheduled: true,
    seconds_remaining: Math.ceil(ticks_remaining / tickrate),
  };
}

/**
 * The line under the "You died" message: the countdown while a respawn is
 * scheduled, or a holding message until the server schedules one.
 */
export function formatRespawnCountdown(countdown: RespawnCountdown): string {
  if (!countdown.scheduled) {
    return "Respawn pending…";
  }
  const seconds: number = countdown.seconds_remaining;
  return `Respawning in ${seconds} second${seconds === 1 ? "" : "s"}`;
}
