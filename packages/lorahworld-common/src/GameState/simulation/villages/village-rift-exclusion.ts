// village-rift-exclusion.ts
//
// No rift ever tears open inside a village (or the spawn town): the ground
// a rift's arch, its approaches and its arrival spot would take is refused
// anywhere on the ground a village is built on (its clearing) or within
// VILLAGE_RIFT_MARGIN cells of it — for the random rifts and an admin's
// `/rift` alike.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import { listVillagesNear, distanceToVillage } from "./world-villages";

/** How far beyond the ground a village is built on the rifts keep. */
export const VILLAGE_RIFT_MARGIN = 4 as const satisfies number;

/** Whether a column may hold part of a rift; true everywhere for a world with no villages. */
export type TRiftColumnAllowed = (x: number, z: number) => boolean;

/**
 * A check of the columns round a point (within `radius`) against the
 * villages there, worked out once: false inside any of them or near one.
 */
export function riftColumnsAllowedNear(
  state: Pick<ILorahworldServerGameState, "world" | "terrain_generator">,
  config: LorahworldServerConfig,
  x: number,
  z: number,
  radius: number,
): TRiftColumnAllowed {
  const villages = listVillagesNear(state, config, x, z, radius + VILLAGE_RIFT_MARGIN);
  if (villages.length === 0) {
    return () => true;
  }
  return (cell_x: number, cell_z: number): boolean =>
    villages.every(({ footprint }) => distanceToVillage(footprint, cell_x + 0.5, cell_z + 0.5) > VILLAGE_RIFT_MARGIN);
}

/** Whether a point stands in (or within the margin of) a village. */
export function isInVillage(
  state: Pick<ILorahworldServerGameState, "world" | "terrain_generator">,
  config: LorahworldServerConfig,
  x: number,
  z: number,
): boolean {
  return listVillagesNear(state, config, x, z, VILLAGE_RIFT_MARGIN).length > 0;
}
