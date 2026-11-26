import {
  DEFAULT_BUILDING_SETTING,
  DEFAULT_INVENTORY_ON_DEATH_SETTING,
  DEFAULT_MOB_DESPAWNING_SETTING,
  DEFAULT_MOB_SPAWNING_SETTING,
  DEFAULT_PVP_SETTING,
  DEFAULT_WORLD_MOVEMENT_FRICTION,
  type BuildingSetting,
  type DungeonPortalsSetting,
  type InventoryOnDeathSetting,
  type MobDespawningSetting,
  type MobSpawningSetting,
  type PvpSetting,
  type WorldId,
} from "@/WorldDefinition";
import type { ILorahworldServerGameState } from "./game-state-schema";
import {
  DEFAULT_ATMOSPHERE_TYPE_ID,
  getAtmosphereTypeDefinition,
  type AtmosphereTypeId,
} from "@/Atmosphere/AtmosphereType";
import type { WeatherCondition } from "@/Atmosphere/WeatherCondition";
import type { TerrainGeneratorId } from "@/Terrain/TerrainGeneratorId";
import type { WorldDungeon } from "@/Dungeons/DungeonState";
import { createTutorialState } from "@/Tutorial/TutorialState";
import { tutorialNpcStates } from "@/Tutorial/tutorial-layout";

/**
 * The per-world settings a fresh game state starts from (the world's `worlds`
 * row on the server). Every field is optional: tests and tools that do not
 * care get the defaults.
 */
export interface IDefaultGameStateWorldSettings {
  mob_spawning?: MobSpawningSetting;
  mob_despawning?: MobDespawningSetting;
  /** What a killed player's pockets do; defaults to keeping everything. */
  inventory_on_death?: InventoryOnDeathSetting;
  /**
   * Whether rifts to dungeons open near the players. Defaults to disabled
   * here — unlike a new world on the server, which takes the configured
   * default — so a test that does not ask for rifts never has one tear
   * open beside its player. A dungeon world is always disabled.
   */
  dungeon_portals?: DungeonPortalsSetting;
  /**
   * Whether players may change the world's blocks. Defaults to enabled —
   * or, for a dungeon world, disabled (the server creates dungeon rows that
   * way), so its walls stand.
   */
  building?: BuildingSetting;
  /** Whether players may hurt each other; defaults to enabled. */
  pvp?: PvpSetting;
  /**
   * What makes the world a dungeon (its `world_dungeons` row on the
   * server): which dungeon, its way out and its saved progress. Unset for
   * every ordinary world.
   */
  dungeon?: WorldDungeon;
  /**
   * What makes the world the tutorial (see @/Tutorial): where its rift out
   * leads — the server's default world. Unset for every other world.
   */
  tutorial?: { exit_world_id: WorldId };
  ground_friction?: number;
  air_friction?: number;
  atmosphere?: AtmosphereTypeId;
  /** Starting weather; defaults to the atmosphere type's initial condition. */
  weather?: WeatherCondition;
  /**
   * The generator the world's terrain is rolled with (its `worlds` row);
   * unset means the config's default. The simulation reads it to find the
   * structures whose garrisons a player is approaching.
   */
  terrain_generator?: TerrainGeneratorId;
}

export function createDefaultGameState(
  world: WorldId,
  settings: IDefaultGameStateWorldSettings = {},
) {
  if (typeof world !== 'string') {
    throw new TypeError("Expected 'world' to be a string!");
  }
  const atmosphere: AtmosphereTypeId =
    settings.atmosphere ?? DEFAULT_ATMOSPHERE_TYPE_ID;
  const defaultGameState: ILorahworldServerGameState = {
    world,
    server_tick: 0,
    player_positions: {},
    users: [],
    latest_player_inputs: {},
    pending_player_inputs: {},
    player_spawn_locations: {},
    player_scheduled_spawns: {},
    player_states: {},
    player_last_death: {},
    terrain: {
      terrains: {},
      chunks: {},
    },
    blocks: {
      blocks: {},
      chunks: {},
      growth_progress: {},
      revision: 0,
    },
    block_breaking: {},
    player_appearances: {},
    player_character_ids: {},
    player_character_names: {},
    mobs: {},
    projectiles: {},
    structure_sites: {},
    ...(settings.terrain_generator
      ? { terrain_generator: settings.terrain_generator }
      : {}),
    mob_spawning: settings.mob_spawning ?? DEFAULT_MOB_SPAWNING_SETTING,
    mob_despawning:
      settings.mob_despawning ?? DEFAULT_MOB_DESPAWNING_SETTING,
    inventory_on_death:
      settings.inventory_on_death ?? DEFAULT_INVENTORY_ON_DEATH_SETTING,
    // No rifts open inside a dungeon, whatever its row says
    dungeon_portals: settings.dungeon
      ? "disabled"
      : (settings.dungeon_portals ?? "disabled"),
    building:
      settings.building ??
      (settings.dungeon ? "disabled" : DEFAULT_BUILDING_SETTING),
    pvp: settings.pvp ?? DEFAULT_PVP_SETTING,
    dungeon_portal_sites: {},
    ...(settings.dungeon
      ? {
          dungeon: {
            ...structuredClone(settings.dungeon),
            posted_spawn_ids: [],
          },
        }
      : {}),
    ...(settings.tutorial
      ? {
          tutorial: createTutorialState(settings.tutorial.exit_world_id),
          // The vale's people stand at their posts from the start
          npcs: tutorialNpcStates(),
        }
      : {}),
    ground_friction:
      settings.ground_friction ??
      DEFAULT_WORLD_MOVEMENT_FRICTION.ground_friction,
    air_friction:
      settings.air_friction ?? DEFAULT_WORLD_MOVEMENT_FRICTION.air_friction,
    atmosphere,
    weather:
      settings.weather ?? getAtmosphereTypeDefinition(atmosphere).weather.initial,
    player_inventories: {},
    player_equipment: {},
    dropped_items: {},
    player_stats: {},
    player_skills: {},
    player_resume_states: {},
  };
  return defaultGameState;
}

export default createDefaultGameState;
