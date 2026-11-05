// arrival-timeline.ts
//
// Arriving in a world, as curves over one clock. The clock starts as the
// loading screen begins to fade off the drawn world (`WorldArrivalDirector`)
// and everything the arrival does reads its own curve off it: the camera
// swooping down from a high shot behind the character into the player's
// view (`arrival-camera.ts`), the mist the world is first seen through
// lifting (`arrival-mist.ts`), the dark iris over the screen's corners
// opening (`hud/ArrivalIris.tsx`) and the HUD fading in last. A deliberate
// press — a key, a click, a touch — or a hit taken "rushes" the arrival:
// its clock runs `ARRIVAL_RUSH_RATE` times faster from then on, so what is
// left plays out in a moment rather than snapping. With reduced motion the
// camera never moves; the fades still run. Pure: the caller passes the
// time.

/** How much faster the rest of the arrival runs once rushed. */
export const ARRIVAL_RUSH_RATE = 5 as const satisfies number;

/** When the camera starts down from the high shot, and how long it takes. */
export const ARRIVAL_CAMERA_DELAY_SECONDS = 0.15 as const satisfies number;
export const ARRIVAL_CAMERA_SECONDS = 2.2 as const satisfies number;

/** When the mist starts to lift, and how long it takes to clear. */
export const ARRIVAL_MIST_DELAY_SECONDS = 0.1 as const satisfies number;
export const ARRIVAL_MIST_SECONDS = 2.5 as const satisfies number;

/** How long the iris takes to open all the way (it opens slowly while the loading screen fades). */
export const ARRIVAL_IRIS_SECONDS = 2 as const satisfies number;

/** When the HUD starts to fade in (the camera is nearly down by then), and over how long. */
export const ARRIVAL_HUD_REVEAL_SECONDS = 1.9 as const satisfies number;
export const ARRIVAL_HUD_FADE_MS = 600 as const satisfies number;

/** When the arrival is over: the last of its curves has settled. */
export const ARRIVAL_SECONDS: number = Math.max(
  ARRIVAL_CAMERA_DELAY_SECONDS + ARRIVAL_CAMERA_SECONDS,
  ARRIVAL_MIST_DELAY_SECONDS + ARRIVAL_MIST_SECONDS,
  ARRIVAL_IRIS_SECONDS,
  ARRIVAL_HUD_REVEAL_SECONDS,
);

/** When the arrival began and, if it was, when it was rushed (milliseconds, one clock). */
export interface IWorldArrivalClock {
  readonly started_at_ms: number;
  readonly rushed_at_ms: number | null;
}

/** Seconds into the arrival at `now_ms`, counting rushed time at the rush rate. */
export function arrivalSeconds(clock: IWorldArrivalClock, now_ms: number): number {
  const { started_at_ms, rushed_at_ms } = clock;
  if (rushed_at_ms === null || now_ms <= rushed_at_ms) {
    return Math.max(0, now_ms - started_at_ms) / 1000;
  }
  const before: number = Math.max(0, rushed_at_ms - started_at_ms) / 1000;
  return before + ((now_ms - rushed_at_ms) / 1000) * ARRIVAL_RUSH_RATE;
}

/** Where each part of the arrival is at one moment. */
export interface IArrivalLook {
  /** How far the camera has come down, 0 (the high shot) to 1 (the player's view); unshaped. */
  readonly camera: number;
  /** How thick the mist is, 1 (closed in) to 0 (lifted). */
  readonly mist: number;
  /** How far the iris has opened, 0 (closed to a peephole) to 1 (open and gone). */
  readonly iris: number;
  /** Whether the HUD has started to fade in. */
  readonly hud: boolean;
  /** Whether the arrival is over. */
  readonly done: boolean;
}

/** Before the arrival begins (under the loading screen): everything at its start. */
export const PENDING_ARRIVAL_LOOK: IArrivalLook = { camera: 0, mist: 1, iris: 0, hud: false, done: false };

/** With no arrival running: nothing applied. */
export const SETTLED_ARRIVAL_LOOK: IArrivalLook = { camera: 1, mist: 0, iris: 1, hud: true, done: true };

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function smoothstep(from: number, to: number, value: number): number {
  const t: number = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** The arrival's look `seconds` in. */
export function resolveArrivalLook(seconds: number, reduced_motion: boolean = false): IArrivalLook {
  const camera: number = reduced_motion
    ? 1
    : clamp01((seconds - ARRIVAL_CAMERA_DELAY_SECONDS) / ARRIVAL_CAMERA_SECONDS);
  const mist: number =
    1 - smoothstep(ARRIVAL_MIST_DELAY_SECONDS, ARRIVAL_MIST_DELAY_SECONDS + ARRIVAL_MIST_SECONDS, seconds);
  // Opens slowly while the loading screen fades off it, then out to the edges
  const iris: number = smoothstep(0, ARRIVAL_IRIS_SECONDS, seconds);
  return {
    camera,
    mist,
    iris,
    hud: seconds >= ARRIVAL_HUD_REVEAL_SECONDS,
    done: seconds >= ARRIVAL_SECONDS,
  };
}
