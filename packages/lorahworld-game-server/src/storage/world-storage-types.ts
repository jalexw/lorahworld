// world-storage-types.ts
//
// The arguments and results of the world store's operations (see
// IGameServerStorage.ts), shared by whichever storage is behind them: the
// dedicated server's Postgres queries, or the in-memory storage of a game
// played offline.

import type { AtmosphereTypeId } from "@lorahworld/common/Atmosphere";
import type { WorldDungeon } from "@lorahworld/common/Dungeons";
import type {
  BuildingSetting,
  DungeonPortalsSetting,
  InventoryOnDeathSetting,
  MobDespawningSetting,
  MobSpawningSetting,
  PvpSetting,
  WorldDefinition,
  WorldMovementFriction,
} from "@lorahworld/common/WorldDefinition";

export interface IEnsureWorldExistsOpts {
  id: string;
  name: string;
  terrain_generator: string;
  /** Only applied when the world is created; an existing world keeps its own. */
  mob_spawning: MobSpawningSetting;
  /** Only applied when the world is created; an existing world keeps its own. */
  mob_despawning: MobDespawningSetting;
  /** Only applied when the world is created; an existing world keeps its own. */
  movement_friction: WorldMovementFriction;
  /** Only applied when the world is created; an existing world keeps its own. */
  atmosphere: AtmosphereTypeId;
  /** Only applied when the world is created; an existing world keeps its own. */
  inventory_on_death: InventoryOnDeathSetting;
  /** Only applied when the world is created; an existing world keeps its own. */
  dungeon_portals: DungeonPortalsSetting;
  /** Only applied when the world is created; an existing world keeps its own. */
  building: BuildingSetting;
  /** Only applied when the world is created; an existing world keeps its own. */
  pvp: PvpSetting;
}

/**
 * What storing a new world did: stored it, or found its id or its name
 * (both unique) already taken.
 */
export type TCreateWorldResult =
  | { created: WorldDefinition }
  | { taken: "id" | "name" };

export interface ISetWorldTimeOverrideOpts {
  /** World to set the time in; omit (or null) to set every world's time. */
  world_id?: string | null;
  /** Daylight cycle value to set; normalized into [0, 1) before it is stored. */
  daylight_cycle: number;
  /** Unix timestamp (ms) the override takes effect at. */
  applied_at_ms: number;
  /** uid of the admin running the command. */
  applied_by_uid: string;
}

export interface ISetWorldMobSpawningOpts {
  /** World to set; omit (or null) to set every world's. */
  world_id?: string | null;
  /** The setting to store. */
  mob_spawning: MobSpawningSetting;
}

export interface ISetWorldInventoryOnDeathOpts {
  /** World to set; omit (or null) to set every world's. */
  world_id?: string | null;
  /** The setting to store. */
  inventory_on_death: InventoryOnDeathSetting;
}

export interface ISetWorldBuildingOpts {
  /** World to set; omit (or null) to set every world's but the dungeons'. */
  world_id?: string | null;
  /** The setting to store. */
  building: BuildingSetting;
}

export interface ISetWorldPvpOpts {
  /** World to set; omit (or null) to set every world's. */
  world_id?: string | null;
  /** The setting to store. */
  pvp: PvpSetting;
}

export interface ISetWorldDungeonPortalsOpts {
  /** World to set; omit (or null) to set every world's but the dungeons'. */
  world_id?: string | null;
  /** The setting to store. */
  dungeon_portals: DungeonPortalsSetting;
}

export interface ICreateDungeonWorldOpts {
  world: WorldDefinition;
  dungeon: WorldDungeon;
}

export interface IEnsureAdminExistsOpts {
  uid: string;
  /** Why they are an admin, for whoever reads the list later. */
  note?: string | null;
}
