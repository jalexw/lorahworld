// tutorial-world.ts
//
// The tutorial world: one shared world every new character starts in (while
// the server's TUTORIAL_WORLD setting is enabled), walked once and never
// returned to. Its id is reserved — no admin can create, swap into or
// portal into a world of that name — and its row is ensured at boot with
// the settings below: the tutorial vale's own generator, an open sky that
// stays fair (no fog or rain to lose the way in), no monsters but the
// training yard's dummies, nothing lost on death, no rifts to dungeons,
// nothing to build or break (the vale's walls stay standing) and no
// players hurting each other. Stepping through the rift at the end of the vale finishes the
// tutorial: the character lands in the server's default world with a fresh
// start (see the server's WorldManager).

import {
  DEFAULT_WORLD_MOVEMENT_FRICTION,
  type BuildingSetting,
  type DungeonPortalsSetting,
  type InventoryOnDeathSetting,
  type MobDespawningSetting,
  type MobSpawningSetting,
  type PvpSetting,
  type WorldMovementFriction,
} from "@/WorldDefinition";
import type { AtmosphereTypeId } from "@/Atmosphere/AtmosphereType";
import type { TerrainGeneratorId } from "@/Terrain/TerrainGeneratorId";
import {
  TUTORIAL_TERRAIN_GENERATOR_ID,
  TUTORIAL_WORLD_ID,
  TUTORIAL_WORLD_NAME,
} from "./tutorial-ids";

export { TUTORIAL_TERRAIN_GENERATOR_ID, TUTORIAL_WORLD_ID, TUTORIAL_WORLD_NAME };

/** Whether a world id is the tutorial world's. */
export function isTutorialWorldId(world_id: string | null | undefined): boolean {
  return world_id === TUTORIAL_WORLD_ID;
}

/** The settings the tutorial world's row is created with. */
export interface ITutorialWorldRowSettings {
  readonly terrain_generator: TerrainGeneratorId;
  readonly mob_spawning: MobSpawningSetting;
  readonly mob_despawning: MobDespawningSetting;
  readonly inventory_on_death: InventoryOnDeathSetting;
  readonly dungeon_portals: DungeonPortalsSetting;
  readonly building: BuildingSetting;
  readonly pvp: PvpSetting;
  readonly atmosphere: AtmosphereTypeId;
  readonly movement_friction: WorldMovementFriction;
}

export const TUTORIAL_WORLD_ROW_SETTINGS: ITutorialWorldRowSettings = {
  terrain_generator: TUTORIAL_TERRAIN_GENERATOR_ID,
  // Nothing comes out after dark: the training dummies are posted by the
  // tutorial itself
  mob_spawning: "no-mobs",
  // The dummies stay on their posts however far off everyone is
  mob_despawning: "never",
  inventory_on_death: "keep_all",
  dungeon_portals: "disabled",
  // The terrace's wall, the crags on the rim and the village stay standing
  building: "disabled",
  // New players walk the vale together without being set upon by each other
  pvp: "disabled",
  // The overworld's sky, but only ever clear or partly cloudy: fog, a
  // morning mist or rain would hide the way on to a new player
  atmosphere: "fair",
  movement_friction: DEFAULT_WORLD_MOVEMENT_FRICTION,
};
