// apply-set-dungeon-portals.ts
//
// An admin's `setDungeonPortals` (the chat's `/dungeonportals`), applied to a
// world's live game state in game-loop order like the other admin world
// commands. Disabling it also closes every rift standing open in the world
// (whoever is inside a dungeon still gets home: the way out leads back to
// where they came in, rift or no rift). A dungeon world never opens rifts,
// whatever it is told.

import type { DungeonPortalsSetting, WorldId } from "@/WorldDefinition";
import {
  closeDungeonPortalSite,
  type IDungeonPortalSiteOpts,
} from "./dungeon-portal-sites";

export interface IApplyDungeonPortalsSettingResult {
  /** The setting the world had before the command. */
  previous: DungeonPortalsSetting;
  /** The setting the world has now. */
  dungeon_portals: DungeonPortalsSetting;
  /** The dungeon worlds whose rifts the switch closed. */
  closed_dungeon_world_ids: WorldId[];
}

export function applyDungeonPortalsSetting(
  opts: IDungeonPortalSiteOpts,
  dungeon_portals: DungeonPortalsSetting,
): IApplyDungeonPortalsSettingResult {
  const { state } = opts;
  const previous: DungeonPortalsSetting = state.dungeon_portals;
  state.dungeon_portals = state.dungeon ? "disabled" : dungeon_portals;
  const closed_dungeon_world_ids: WorldId[] = [];
  if (state.dungeon_portals === "disabled") {
    for (const dungeon_world_id of Object.keys(state.dungeon_portal_sites)) {
      if (closeDungeonPortalSite(opts, dungeon_world_id)) {
        closed_dungeon_world_ids.push(dungeon_world_id);
      }
    }
    delete state.next_dungeon_portal_check_tick;
  }
  return { previous, dungeon_portals: state.dungeon_portals, closed_dungeon_world_ids };
}

export default applyDungeonPortalsSetting;
