"use client";

import { create } from "zustand";
import {
  arrivalSeconds,
  PENDING_ARRIVAL_LOOK,
  resolveArrivalLook,
  SETTLED_ARRIVAL_LOOK,
  type IArrivalLook,
  type IWorldArrivalClock,
} from "@/game/world-arrival/arrival-timeline";

/**
 * Where the arrival into the world stands (see `world-arrival/`):
 * - `pending`: the game view is mounted under the loading screen — the
 *   camera waits at the high shot, the mist and the iris closed, the HUD
 *   hidden;
 * - `arriving`: the loading screen is fading and the arrival's clock runs;
 * - `settled`: nothing of it applies (the default, so a view mounted
 *   without the director — or after the arrival — is the plain game).
 */
export type TWorldArrivalPhase = "pending" | "arriving" | "settled";

export interface WorldArrivalStore {
  phase: TWorldArrivalPhase;
  /** The running arrival's clock (null unless `arriving`). */
  clock: IWorldArrivalClock | null;
  /** Whether the player asked for reduced motion: the camera never moves. */
  reduced_motion: boolean;
  /** Whether the HUD has been let fade in. */
  hud_revealed: boolean;
  /** Seconds the arrival is held at for a screenshot (the debug handle), or null. */
  pinned_seconds: number | null;
  /** A game view mounted under the loading screen: hold the arrival at its start. */
  prepare: (reduced_motion: boolean) => void;
  /** The loading screen began to fade: start the clock (only from `pending`). */
  begin: (now_ms: number) => void;
  /** Play out the rest quickly (only while arriving, and only the first time). */
  rush: (now_ms: number) => void;
  revealHud: () => void;
  settle: () => void;
  /** For screenshots: hold the arrival `seconds` in (replaying it if over); null lets it end. */
  pin: (seconds: number | null) => void;
}

export const useWorldArrivalStore = create<WorldArrivalStore>()((set, get) => ({
  phase: "settled",
  clock: null,
  reduced_motion: false,
  hud_revealed: true,
  pinned_seconds: null,
  prepare: (reduced_motion: boolean): void =>
    set({ phase: "pending", clock: null, reduced_motion, hud_revealed: false, pinned_seconds: null }),
  begin: (now_ms: number): void => {
    if (get().phase === "pending") {
      set({ phase: "arriving", clock: { started_at_ms: now_ms, rushed_at_ms: null } });
    }
  },
  rush: (now_ms: number): void => {
    const { phase, clock } = get();
    if (phase === "arriving" && clock && clock.rushed_at_ms === null) {
      set({ clock: { ...clock, rushed_at_ms: now_ms } });
    }
  },
  revealHud: (): void => {
    if (!get().hud_revealed) {
      set({ hud_revealed: true });
    }
  },
  settle: (): void => set({ phase: "settled", clock: null, hud_revealed: true, pinned_seconds: null }),
  pin: (seconds: number | null): void => {
    if (seconds === null) {
      get().settle();
      return;
    }
    set({
      phase: "arriving",
      clock: get().clock ?? { started_at_ms: 0, rushed_at_ms: null },
      pinned_seconds: seconds,
      hud_revealed: resolveArrivalLook(seconds).hud,
    });
  },
}));

/** The arrival's look for a store state at `now_ms`. Pure. */
export function arrivalLookOf(
  state: Pick<WorldArrivalStore, "phase" | "clock" | "reduced_motion"> & { pinned_seconds?: number | null },
  now_ms: number,
): IArrivalLook {
  if (state.phase === "pending") {
    return state.reduced_motion ? { ...PENDING_ARRIVAL_LOOK, camera: 1 } : PENDING_ARRIVAL_LOOK;
  }
  if (state.phase === "settled" || !state.clock) {
    return SETTLED_ARRIVAL_LOOK;
  }
  const seconds: number = state.pinned_seconds ?? arrivalSeconds(state.clock, now_ms);
  return resolveArrivalLook(seconds, state.reduced_motion);
}

/**
 * The arrival's look right now — what the camera, the atmosphere and the
 * iris read every frame (a store read and a little arithmetic; never
 * re-renders React).
 */
export function getWorldArrivalLook(now_ms: number = performance.now()): IArrivalLook {
  return arrivalLookOf(useWorldArrivalStore.getState(), now_ms);
}

export default useWorldArrivalStore;
