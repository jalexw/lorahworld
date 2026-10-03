// tick-pacing.ts
//
// When the next tick is due. The loop runs at a fixed rate against absolute
// deadlines: tick n+1 is due one period after tick n was due, however late
// the timer fired or however long tick n took. (Sleeping "the period minus
// the last tick's processing time" instead let every timer's lateness —
// about a millisecond a tick — accumulate: the loop ran ~38 ticks a second
// rather than 40, so the server consumed fewer movement inputs than clients
// sent, overflowed their input queues and dropped steps the clients had
// already predicted, which they then had to correct.)
//
// After a slow tick the loop catches up by running the overdue ticks back to
// back, so the world keeps pace with real time. A stall longer than
// MAX_CATCH_UP_TICKS is not caught up: the schedule re-anchors on now,
// rather than bursting through a backlog of ticks with no inputs queued for
// them.

/** At most this many overdue ticks are run back to back to catch up. */
export const MAX_CATCH_UP_TICKS = 4 as const satisfies number;

export interface ITickPace {
  /** When the next tick is due (same clock as `now`). */
  due: number;
  /** How long to wait before running it (0 = at once). */
  delay: number;
  /** Ticks the schedule gave up on after a long stall (0 normally). */
  skipped: number;
}

/**
 * The next tick's deadline and wait, given when the tick that just ran was
 * due, the period between ticks, and the time now.
 */
export function paceNextTick(
  previous_due: number,
  period_ms: number,
  now: number,
  max_catch_up_ticks: number = MAX_CATCH_UP_TICKS,
): ITickPace {
  const due: number = previous_due + period_ms;
  const behind: number = now - due;
  if (behind > max_catch_up_ticks * period_ms) {
    return {
      due: now,
      delay: 0,
      skipped: Math.floor(behind / period_ms),
    };
  }
  return { due, delay: Math.max(0, due - now), skipped: 0 };
}
