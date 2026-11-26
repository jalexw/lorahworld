// player-autosave-timer.ts
//
// The host's clock for the periodic autosave: every interval it asks the
// world manager to have each running world save the players whose state
// changed (`WorldManager.autosaveNow`; the worlds' side is
// player-state-autosave.ts). Players' state is saved anyway when they leave
// a world and when the server shuts down gracefully; the autosave bounds
// what a crash can lose to one interval.

/** How often the running worlds save their players' state, unless the host says otherwise. */
export const DEFAULT_PLAYER_AUTOSAVE_INTERVAL_MS = 60_000 as const satisfies number;

/** Calls `fn` every `ms` until the returned function is called. */
export type TScheduleRepeating = (fn: () => void, ms: number) => () => void;

const scheduleWithSetInterval: TScheduleRepeating = (fn, ms) => {
  const timer = setInterval(fn, ms);
  // Never what keeps a process alive (where timers can be unref'd)
  (timer as { unref?: () => void }).unref?.();
  return (): void => clearInterval(timer);
};

export interface IStartPlayerAutosaveTimerOpts {
  /** Milliseconds between autosaves; 0 (or less) turns the autosave off. */
  intervalMs: number;
  /** Ask the running worlds to autosave; returns how many were asked. */
  autosave: () => number;
  /** Injectable for tests; setInterval by default. */
  schedule?: TScheduleRepeating;
}

export interface IPlayerAutosaveTimer {
  /** Whether autosaves are scheduled at all. */
  readonly enabled: boolean;
  /** Stop autosaving (idempotent). */
  stop(): void;
}

/** Start autosaving every `intervalMs` (nothing at all when it is 0). */
export function startPlayerAutosaveTimer(
  opts: IStartPlayerAutosaveTimerOpts,
): IPlayerAutosaveTimer {
  if (!(opts.intervalMs > 0)) {
    return { enabled: false, stop: (): void => {} };
  }
  const schedule: TScheduleRepeating = opts.schedule ?? scheduleWithSetInterval;
  let cancel: (() => void) | null = schedule((): void => {
    opts.autosave();
  }, opts.intervalMs);
  return {
    enabled: true,
    stop: (): void => {
      cancel?.();
      cancel = null;
    },
  };
}

export default startPlayerAutosaveTimer;
