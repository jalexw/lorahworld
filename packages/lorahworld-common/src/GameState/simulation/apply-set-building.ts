// apply-set-building.ts
//
// The world's building setting: whether players may change its blocks.
// With it disabled (a dungeon world's, or an admin's `/building disabled`)
// placing, breaking, tilling and sowing are all refused — the resolvers in
// apply-block-edit.ts and apply-farming-actions.ts ask
// `isBuildingEnabled` — and a break in progress is abandoned on its next
// tick. Chests still open and ripe crops still harvest. An admin's
// `setBuilding` is applied here in game-loop order like the other admin
// world commands.

import type { ILorahworldServerGameState } from "../game-state-schema";
import type { BuildingSetting } from "@/WorldDefinition";

/** Whether players may place, break, till and sow in the world. */
export function isBuildingEnabled(
  state: Pick<ILorahworldServerGameState, "building">,
): boolean {
  return state.building === "enabled";
}

export interface IApplyBuildingSettingResult {
  /** The setting the world had before the command. */
  previous: BuildingSetting;
  /** The setting the world has now. */
  building: BuildingSetting;
}

/** Switch the world's building setting. Applying the current one is harmless. */
export function applyBuildingSetting(
  state: ILorahworldServerGameState,
  building: BuildingSetting,
): IApplyBuildingSettingResult {
  const previous: BuildingSetting = state.building;
  state.building = building;
  return { previous, building };
}

export default applyBuildingSetting;
