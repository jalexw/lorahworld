// tutorial-world-row.ts
//
// The tutorial world's `worlds` row as the server ensures it at boot (and
// re-creates it after an admin deletes it): the reserved id, its name, and
// the fixed settings of `@lorahworld/common/Tutorial` — whatever the
// server's defaults for new worlds are.

import type { IEnsureWorldExistsOpts } from "@/storage/world-storage-types";
import {
  TUTORIAL_WORLD_ID,
  TUTORIAL_WORLD_NAME,
  TUTORIAL_WORLD_ROW_SETTINGS,
} from "@lorahworld/common/Tutorial";

export function tutorialWorldRowOpts(): IEnsureWorldExistsOpts {
  const settings = TUTORIAL_WORLD_ROW_SETTINGS;
  return {
    id: TUTORIAL_WORLD_ID,
    name: TUTORIAL_WORLD_NAME,
    terrain_generator: settings.terrain_generator,
    mob_spawning: settings.mob_spawning,
    mob_despawning: settings.mob_despawning,
    movement_friction: { ...settings.movement_friction },
    atmosphere: settings.atmosphere,
    inventory_on_death: settings.inventory_on_death,
    dungeon_portals: settings.dungeon_portals,
    building: settings.building,
    pvp: settings.pvp,
  };
}

export default tutorialWorldRowOpts;
