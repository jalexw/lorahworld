"use client";

import type { AnnounceMobStateEvent } from "@lorahworld/common/SocketEvents";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

/**
 * One mob as the client knows it: the latest per-tick server snapshot plus
 * when it last took damage (drives the hit flash on its model). Positions are
 * extrapolated from position + velocity in the frame loop, mirroring how
 * remote players are rendered.
 */
export interface MobsStoreItem
  extends Omit<AnnounceMobStateEvent, "type" | "world"> {
  /** performance.now() of the last entityDamaged event targeting this mob. */
  last_damaged_at_ms: number | null;
}

export interface MobsStoreState {
  mobs: Record<string, MobsStoreItem>;
}

export interface MobsStoreActions {
  setMobState: (event: AnnounceMobStateEvent) => void;
  markMobDamaged: (mob_id: string) => void;
  removeMob: (mob_id: string) => void;
  clearMobs: () => void;
}

export interface MobsStore extends MobsStoreState, MobsStoreActions {}

export const useMobsStore = create<MobsStore>()(
  subscribeWithSelector((set) => ({
    mobs: {},
    setMobState: (event: AnnounceMobStateEvent) =>
      set((state: MobsStoreState) => {
        // Drop snapshots that arrive out of order (or after a despawn removed
        // the mob and a stale tick tries to resurrect it).
        const existing: MobsStoreItem | undefined = state.mobs[event.mob_id];
        if (existing && existing.server_tick >= event.server_tick) {
          return state;
        }
        return {
          mobs: {
            ...state.mobs,
            [event.mob_id]: {
              mob_id: event.mob_id,
              mob_type_id: event.mob_type_id,
              ...(event.variant_id !== undefined
                ? { variant_id: event.variant_id }
                : {}),
              position: event.position,
              velocity: event.velocity,
              health: event.health,
              max_health: event.max_health,
              facing_yaw: event.facing_yaw,
              // Bound, chilled, burning: kept by identity while unchanged
              ...(event.status_effects && event.status_effects.length > 0
                ? {
                    status_effects:
                      existing?.status_effects &&
                      existing.status_effects.join() === event.status_effects.join()
                        ? existing.status_effects
                        : event.status_effects,
                  }
                : {}),
              // A woolly animal shorn of its fleece (until it grows back)
              ...(event.shorn === true ? { shorn: true as const } : {}),
              server_tick: event.server_tick,
              server_timestamp: event.server_timestamp,
              last_damaged_at_ms: existing?.last_damaged_at_ms ?? null,
            },
          },
        };
      }),
    markMobDamaged: (mob_id: string) =>
      set((state: MobsStoreState) => {
        const existing: MobsStoreItem | undefined = state.mobs[mob_id];
        if (!existing) {
          return state;
        }
        return {
          mobs: {
            ...state.mobs,
            [mob_id]: { ...existing, last_damaged_at_ms: performance.now() },
          },
        };
      }),
    removeMob: (mob_id: string) =>
      set((state: MobsStoreState) => {
        if (!(mob_id in state.mobs)) {
          return state;
        }
        const mobs = { ...state.mobs };
        delete mobs[mob_id];
        return { mobs };
      }),
    clearMobs: () => set({ mobs: {} }),
  })),
);

export default useMobsStore;
