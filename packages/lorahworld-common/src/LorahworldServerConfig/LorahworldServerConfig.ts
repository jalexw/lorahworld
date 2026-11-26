// LorahworldServerConfig.ts

import type { z as zod } from "zod";
import DefaultChunkSize from "./DefaultChunkSize";
import { createTerrainGeneratorIdSchema } from "@/Terrain/TerrainGeneratorId";
import {
  createMobSpawningSettingSchema,
  createMobDespawningSettingSchema,
  createInventoryOnDeathSettingSchema,
  createDungeonPortalsSettingSchema,
  createBuildingSettingSchema,
  createPvpSettingSchema,
  createWorldIdSchema,
} from "@/WorldDefinition";
import { createMovementFrictionCoefficientSchema } from "@/physics/MovementFriction";
import { createAtmosphereTypeIdSchema } from "@/Atmosphere/AtmosphereType";

export const MIN_TICKRATE = 20 as const satisfies number;
/**
 * Ticks in one in-game day. The real duration of a day/night cycle is this
 * divided by the server's tickrate, so the value is calibrated against the
 * default 40 ticks/sec: 72000 / 40 = 1800 real seconds, i.e. ~30 real minutes
 * per full sunrise → sunset → sunrise cycle.
 */
export const IN_GAME_DAY_TICKS = 72000 as const satisfies number;

export function createLorahworldServerConfigSchema(z: typeof zod) {
  return z
    .object({
      environment: z.enum([
        'development',
        'test',
        'staging',
        'production'
      ]),
      api_server_id: z.string().min(1, "API server ID must be non-empty!"),
      tickrate: z
        .number()
        .min(MIN_TICKRATE)
        .describe("Number of game ticks per real-life second"),
      ticks_per_game_day: z
        .number()
        .refine(
          (val) => val === IN_GAME_DAY_TICKS,
          `Number of ticks per in-game day should be fixed at '${IN_GAME_DAY_TICKS}'`,
        )
        .describe(
          "The number of game ticks to pass for one in-game day to pass.",
        ),
      debug: z.boolean().describe("Enable debug mode"),
      game_server_port: z.number().nonnegative().int(),
      server_name: z.string().min(1),
      max_players: z.number().nonnegative().int(),
      respawn_time: z
        .number()
        .nonnegative()
        .int()
        .describe(
          "Number of game ticks ahead to schedule a spawn event after a player joins or dies",
        ),
      max_health: z
        .number()
        .nonnegative()
        .describe(
          "What's the maximum amount of health that a character can have?",
        ),
      max_mana: z
        .number()
        .nonnegative()
        .describe(
          "What's the maximum amount of mana that a character can have?",
        ),
      chunk_size: z
        .number()
        .nonnegative()
        .default(DefaultChunkSize)
        .describe("What is the width and length of each world chunk?"),
      chunk_render_distance: z
        .number()
        .nonnegative()
        .describe("How many chunks away from the user should be rendered?"),
      client_max_render_distance: z
        .number()
        .int()
        .positive()
        .describe(
          "Farthest chunk distance (Chebyshev) from a player the server answers queryTerrain requests for (admins exempt); the upper bound of the client's render distance setting.",
        ),
      default_world_id: createWorldIdSchema(z),
      default_terrain_generator: createTerrainGeneratorIdSchema(z).describe(
        "Identifier of the registered terrain generator used for the default world and new worlds without a generator specified.",
      ),
      default_mob_spawning: createMobSpawningSettingSchema(z).describe(
        "Mob spawning setting used for the default world and new worlds without a setting specified ('peaceful' worlds only spawn the passive animals, 'no-mobs' worlds nothing at all).",
      ),
      default_mob_despawning: createMobDespawningSettingSchema(z).describe(
        "Mob despawning setting used for the default world and new worlds without a setting specified ('never' keeps mobs until they are killed).",
      ),
      default_inventory_on_death: createInventoryOnDeathSettingSchema(z).describe(
        "Inventory-on-death rule used for the default world and new worlds without one specified: 'keep_all' loses nothing on death, 'drop_all' drops everything where the player fell, 'keep_equipment' drops resources but keeps gear.",
      ),
      default_ground_friction: createMovementFrictionCoefficientSchema(z).describe(
        "Per-second ground friction used for the default world and new worlds without one specified (see physics/MovementFriction.ts).",
      ),
      default_air_friction: createMovementFrictionCoefficientSchema(z).describe(
        "Per-second air friction used for the default world and new worlds without one specified (see physics/MovementFriction.ts).",
      ),
      default_atmosphere: createAtmosphereTypeIdSchema(z).describe(
        "Atmosphere type used for the default world and new worlds without one specified ('overworld' open sky with weather, 'fair' open sky that stays clear or partly cloudy, 'cavern' dark cave with none).",
      ),
      default_dungeon_portals: createDungeonPortalsSettingSchema(z).describe(
        "Dungeon portal setting used for the default world and new worlds without one specified: 'enabled' opens rifts to dungeons near players now and then, 'disabled' never does.",
      ),
      default_building: createBuildingSettingSchema(z).describe(
        "Building setting used for the default world and new worlds without one specified: 'enabled' lets players place and break blocks, till and sow; 'disabled' lets nobody. Dungeon worlds are always created disabled.",
      ),
      default_pvp: createPvpSettingSchema(z).describe(
        "PvP setting used for the default world and new worlds without one specified (dungeon worlds included): 'enabled' lets players hurt each other, 'disabled' does not.",
      ),

    })
    .required({
      environment: true,
      api_server_id: true,
      tickrate: true,
      ticks_per_game_day: true,
      debug: true,
      game_server_port: true,
      server_name: true,
      max_players: true,
      respawn_time: true,
      max_health: true,
      max_mana: true,
      chunk_size: true,
      chunk_render_distance: true,
      client_max_render_distance: true,
      default_world_id: true,
      default_terrain_generator: true,
      default_mob_spawning: true,
      default_mob_despawning: true,
      default_inventory_on_death: true,
      default_ground_friction: true,
      default_air_friction: true,
      default_atmosphere: true,
      default_dungeon_portals: true,
      default_building: true,
      default_pvp: true,
    })
    .strict();
}

export default createLorahworldServerConfigSchema;

export type LorahworldServerConfig = zod.infer<
  ReturnType<typeof createLorahworldServerConfigSchema>
>;
