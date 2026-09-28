"use client";

import type { AnnounceProjectileSpawnedEvent } from "@lorahworld/common/SocketEvents";
import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

/**
 * A projectile in flight. The server only announces the spawn (projectiles
 * fly in a straight line at constant velocity, arcing down under their
 * `gravity` if they have any) and the removal, so the frame loop
 * extrapolates the position from the spawn (see `projectile-flight.ts`).
 */
export interface ProjectilesStoreItem
  extends Omit<AnnounceProjectileSpawnedEvent, "type" | "world"> {}

export interface ProjectilesStoreState {
  projectiles: Record<string, ProjectilesStoreItem>;
}

export interface ProjectilesStoreActions {
  setProjectile: (event: AnnounceProjectileSpawnedEvent) => void;
  removeProjectile: (projectile_id: string) => void;
  clearProjectiles: () => void;
}

export interface ProjectilesStore
  extends ProjectilesStoreState,
    ProjectilesStoreActions {}

export const useProjectilesStore = create<ProjectilesStore>()(
  subscribeWithSelector((set) => ({
    projectiles: {},
    setProjectile: (event: AnnounceProjectileSpawnedEvent) =>
      set((state: ProjectilesStoreState) => ({
        projectiles: {
          ...state.projectiles,
          [event.projectile_id]: {
            projectile_id: event.projectile_id,
            projectile_type_id: event.projectile_type_id,
            owner: event.owner,
            position: event.position,
            velocity: event.velocity,
            ...(event.gravity !== undefined ? { gravity: event.gravity } : {}),
            ...(event.scale !== undefined ? { scale: event.scale } : {}),
            server_tick: event.server_tick,
            server_timestamp: event.server_timestamp,
          },
        },
      })),
    removeProjectile: (projectile_id: string) =>
      set((state: ProjectilesStoreState) => {
        if (!(projectile_id in state.projectiles)) {
          return state;
        }
        const projectiles = { ...state.projectiles };
        delete projectiles[projectile_id];
        return { projectiles };
      }),
    clearProjectiles: () => set({ projectiles: {} }),
  })),
);

export default useProjectilesStore;
