import type { z as zod } from "zod";
import { createClientControlsInputSchema } from "@/ClientControlsInput";
import { serverPlayerStateSchema } from "./ServerPlayerState";
import { serverPlayerMovementDataSchema } from "./ServerPlayerMovementData";
import TerrainMap from "@/Terrain/TerrainMap";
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
import { createCharacterNameSchema, createPlayerAppearanceDefinitionSchema } from "@/player";
import { createPlayerResumeStateSchema } from "./PlayerResumeState";
import { serverMobStateSchema } from "@/Combat/ServerMobState";
import { serverProjectileStateSchema } from "@/Combat/ServerProjectileState";
import { serverSpellZoneStateSchema } from "@/Combat/ServerSpellZoneState";
import { createWorldBlockDataSchema } from "@/Blocks/WorldBlockData";
import { createBlockBreakingStateSchema } from "@/Blocks/BlockBreaking";
import { createInventoryStateSchema } from "@/Inventory/InventoryItemSchema";
import { createEquipmentStateSchema } from "@/Equipment/EquipmentState";
import { createServerDroppedItemStateSchema } from "@/Inventory/DroppedItem";
import { createPlayerStatsSchema } from "@/PlayerStats/PlayerStatsSchema";
import { createPlayerSkillsSchema } from "@/SkillTrees/SkillTreeProgress";
import { createAtmosphereTypeIdSchema } from "@/Atmosphere/AtmosphereType";
import { createWeatherConditionSchema } from "@/Atmosphere/WeatherCondition";
import { createStructureSiteStateSchema } from "@/Structures/StructureSiteState";
import { createHeldItemStateSchema } from "./held-item-state";
import { createPlayerEmoteStateSchema } from "@/Emotes/PlayerEmoteState";
import { createGameModeIdSchema } from "@/GameModes/GameModeId";
import { createTerrainGeneratorIdSchema } from "@/Terrain/TerrainGeneratorId";
import {
  createDungeonPortalSiteSchema,
  createDungeonStateSchema,
} from "@/Dungeons/DungeonState";
import { createTutorialStateSchema } from "@/Tutorial/TutorialState";
import { createClearedDungeonsSchema } from "@/Dungeons/cleared-dungeons";
import { createPlayerSpawnPointsSchema } from "@/player/spawn-points";
import { createQuestLogSchema } from "@/Quests/QuestLog";
import { createFishingLineStateSchema } from "@/Fishing/FishingLineState";
import { createNpcConversationSchema } from "@/Npcs/NpcConversation";
import { createNpcIdSchema, createServerNpcStateSchema } from "@/Npcs/ServerNpcState";

export function createLorahworldGameStateSchema(z: typeof zod) {
  const validServerTickSchema = z.number().nonnegative().int();

  const uuidSchema = z.string().uuid();

  const lorahworldServerGameStateSchema = z
    .object({
      world: createWorldIdSchema(z),
      server_tick: validServerTickSchema,
      users: uuidSchema.array().readonly(),
      // uid => the movement input the player's last physics step ran with
      // (held for steps with nothing queued; its sequence is what the
      // broadcast acknowledges)
      latest_player_inputs: z
        .record(uuidSchema, createClientControlsInputSchema(z))
        .optional(),
      // uid => movement inputs that arrived but have not run yet, oldest
      // first, one per fixed physics step (see simulation/player-input-queue.ts)
      pending_player_inputs: z
        .record(uuidSchema, createClientControlsInputSchema(z).array())
        .optional(),
      player_spawn_locations: z.record(
        uuidSchema,
        z.tuple([z.number(), z.number(), z.number()]),
      ),
      player_positions: z.record(
        uuidSchema,
        serverPlayerMovementDataSchema,
      ),
      player_scheduled_spawns: z.record(uuidSchema, validServerTickSchema),
      player_states: z.record(uuidSchema, serverPlayerStateSchema),
      player_last_death: z.record(uuidSchema, validServerTickSchema),
      terrain: TerrainMap.schema(z),
      // the terrain generator the world is stored with; the simulation
      // resolves it to find the structures near players (absent = the
      // config's default generator)
      terrain_generator: createTerrainGeneratorIdSchema(z).optional(),
      // voxel blocks on the world lattice (generated trees + player builds)
      blocks: createWorldBlockDataSchema(z),
      // uid => the block that player is currently breaking and how far along
      // they are; ticked by the simulation, gone once the block gives way
      block_breaking: z.record(uuidSchema, createBlockBreakingStateSchema(z)),
      // uid => id of the character the user is playing
      player_character_ids: z.record(uuidSchema, uuidSchema),
      // uid => name of the character the user is playing
      player_character_names: z.record(uuidSchema, createCharacterNameSchema(z)),
      player_appearances: z.record(uuidSchema, createPlayerAppearanceDefinitionSchema(z)),
      // mob instance id => live mob (NPC monster) state
      mobs: z.record(uuidSchema, serverMobStateSchema),
      // projectile instance id => projectile (e.g. fireball) in flight
      projectiles: z.record(uuidSchema, serverProjectileStateSchema),
      // zone id => a lingering spell zone on the ground (a wildfire, a
      // quicksand, a sacred grove), pulsing until it is gone; absent = none
      spell_zones: z.record(uuidSchema, serverSpellZoneStateSchema).optional(),
      // server tick at which the world next tries to spawn a mob
      next_mob_spawn_tick: validServerTickSchema.optional(),
      // structure site key => the garrison roused there (see @/Structures)
      structure_sites: z.record(z.string(), createStructureSiteStateSchema(z)),
      // server tick at which the world next looks for structures near players
      next_structure_garrison_check_tick: validServerTickSchema.optional(),
      // when the villages round the players are next checked for their people
      next_village_resident_check_tick: validServerTickSchema.optional(),
      // the world's mob spawning setting ('peaceful' worlds only spawn the
      // passive animals, 'no-mobs' worlds nothing at all)
      mob_spawning: createMobSpawningSettingSchema(z),
      // the world's mob despawning setting ('never' keeps mobs however far
      // players roam; 'distant' culls the ones nobody is near)
      mob_despawning: createMobDespawningSettingSchema(z),
      // the world's inventory-on-death rule: what a killed player's pockets
      // do (kept, all spilled where they fell, or only the gear kept)
      inventory_on_death: createInventoryOnDeathSettingSchema(z),
      // whether rifts to dungeons open near the players now and then (see
      // @/Dungeons); always 'disabled' in a dungeon world itself
      dungeon_portals: createDungeonPortalsSettingSchema(z),
      // whether players may change the world's blocks — place, break, till,
      // sow ('disabled' in a dungeon world, so its walls stand); announced
      // on every timeSync so the client never tries
      building: createBuildingSettingSchema(z),
      // whether players may hurt each other — 'disabled' lets a player's
      // strikes and damaging projectiles pass through the other players
      pvp: createPvpSettingSchema(z),
      // dungeon world id => a rift standing open in this world, leading there
      // (in memory only, like the rift's blocks: a restart closes them all)
      dungeon_portal_sites: z.record(createWorldIdSchema(z), createDungeonPortalSiteSchema(z)),
      // server tick at which the world next considers opening a rift
      next_dungeon_portal_check_tick: validServerTickSchema.optional(),
      // set only in a dungeon world: which dungeon it is, where its exit rift
      // leads and how far it has been cleared (see @/Dungeons)
      dungeon: createDungeonStateSchema(z).optional(),
      // set only in the tutorial world: where its rift leads, every
      // player's place in the tutorial and its training dummies (see
      // @/Tutorial)
      tutorial: createTutorialStateSchema(z).optional(),
      // npc id => an NPC standing in the world to talk to (see @/Npcs): the
      // tutorial vale's people, posted as it boots, and the villagers of the
      // villages players are near. Absent = nobody.
      npcs: z.record(createNpcIdSchema(z), createServerNpcStateSchema(z)).optional(),
      // village site key => the ids of its people posted in `npcs` and the
      // village's footprint (see simulation/villages/); in memory only
      village_residents: z
        .record(
          z.string(),
          z
            .object({
              npc_ids: z.array(createNpcIdSchema(z)),
              footprint: z.object({
                min_x: z.number(),
                min_z: z.number(),
                max_x: z.number(),
                max_z: z.number(),
              }),
            })
            .strict(),
        )
        .optional(),
      // uid => the NPC a player is talking to and the dialog node they were
      // last shown; gone once the talk ends, they walk off or leave
      npc_conversations: z.record(uuidSchema, createNpcConversationSchema(z)).optional(),
      // the world's movement friction (per second, see MovementFriction.ts):
      // what player physics simulates with, and what timeSync announces
      ground_friction: createMovementFrictionCoefficientSchema(z),
      air_friction: createMovementFrictionCoefficientSchema(z),
      // the world's atmosphere type (fixed per world): decides the sky, fog
      // and light the client draws and which weather the world can have
      atmosphere: createAtmosphereTypeIdSchema(z),
      // the world's current weather; rolled forward by the simulation on the
      // atmosphere's schedule and announced on every timeSync
      weather: createWeatherConditionSchema(z),
      // server tick the current spell of weather ends on (unset while the
      // atmosphere's weather is fixed, or until the first tick schedules it)
      next_weather_change_tick: validServerTickSchema.optional(),
      // the world's daylight cycle phase this tick (0 sunrise, 0.25 noon,
      // 0.5 sunset, 0.75 midnight), stamped from the world's clock by the
      // game loop before it simulates; with the atmosphere and the weather
      // it decides how dark the world is (see Atmosphere/world-light.ts),
      // which decides what the mob spawner puts out. Absent counts as night.
      daylight_cycle: z.number().min(0).lt(1).optional(),
      // the world's clock this tick (ms since its epoch), stamped beside the
      // daylight cycle; the moon's cycle is read off it, so the mob spawner
      // knows a blood moon night (see Atmosphere/moon.ts). Absent — a bare
      // state no clock has been read into — the moon changes nothing.
      world_time_ms: z.number().min(0).optional(),
      // uid => the player's inventory (hotbar + backpack slots); empty on join
      player_inventories: z.record(uuidSchema, createInventoryStateSchema(z)),
      // uid => what the player wears (see @/Equipment); persisted with the
      // character, the starter outfit on a first join
      player_equipment: z.record(uuidSchema, createEquipmentStateSchema(z)),
      // dropped item id => item stack lying (or flying) in the world
      dropped_items: z.record(uuidSchema, createServerDroppedItemStateSchema(z)),
      // uid => the player's stat block (attack, defense, ...); base values on join
      player_stats: z.record(uuidSchema, createPlayerStatsSchema(z)),
      // uid => the player's skill tree progress (experience and learned
      // ranks per tree); persisted with the character, empty on a first join
      player_skills: z.record(uuidSchema, createPlayerSkillsSchema(z)),
      // uid => what the player's first spawn after joining resumes from
      // (their persisted vitals and position); consumed by that spawn
      player_resume_states: z.record(uuidSchema, createPlayerResumeStateSchema(z)),
      // uid => true for a player in god mode (the admin `/god`): nothing
      // damages them. Set by the join (the main thread remembers it across
      // worlds) and the setGodMode command; dropped on leave.
      player_god_mode: z.record(uuidSchema, z.literal(true)).optional(),
      // uid => the player's game mode, for players not in survival (a
      // spectator, through the admin `/gamemode` — see @/GameModes). Set by
      // the join (the main thread remembers it across worlds) and the
      // setGameMode command; dropped on leave.
      player_game_modes: z.record(uuidSchema, createGameModeIdSchema(z)).optional(),
      // uid => the party the player is in (see @/Parties), for players in
      // one. Set by the join (the main thread keeps the parties, across
      // worlds) and the setPlayerParty command; dropped on leave.
      player_parties: z.record(uuidSchema, z.string().uuid()).optional(),
      // uid => the hotbar slot the player holds and the item last announced
      // in their hand (see held-item-state.ts); set on join, dropped on leave
      player_held_items: z.record(uuidSchema, createHeldItemStateSchema(z)).optional(),
      // uid => the last emote the player acted out here and its tick (see
      // @/Emotes): what the emote cooldown counts from; dropped on leave
      player_emotes: z.record(uuidSchema, createPlayerEmoteStateSchema(z)).optional(),
      // uid => the dungeon types the player has cleared (see
      // @/Dungeons/cleared-dungeons): persisted with the character, set on
      // join for a player who has cleared any, added to as a dungeon falls
      // with them in it, and read by the overworld's rifts (the Demon
      // King's Castle only opens to someone who has cleared the rest)
      player_dungeons_cleared: z.record(uuidSchema, createClearedDungeonsSchema(z)).optional(),
      // uid => every world's bed the player has made their spawn point (see
      // @/player/spawn-points): persisted with the character, set on join
      // for a player who has any, and read (this world's entry) when they
      // spawn here with nowhere else to be — dropped on leave
      player_spawn_points: z.record(uuidSchema, createPlayerSpawnPointsSchema(z)).optional(),
      // uid => the player's quest log (see @/Quests): persisted with the
      // character, set on join for a player who has one, changed by quest
      // givers' replies and as their objectives are counted — dropped on
      // leave
      player_quests: z.record(uuidSchema, createQuestLogSchema(z)).optional(),
      // uid => the player's fishing line out (see @/Fishing and
      // simulation/fishing): cast, its float landing, its next bite;
      // dropped with the rod, on leave, or when reeled in
      fishing_lines: z.record(uuidSchema, createFishingLineStateSchema(z)).optional(),
    })
    .required({
      world: true,
      server_tick: true,
      users: true,
      player_positions: true,
      player_spawn_locations: true,
      player_scheduled_spawns: true,
      player_states: true,
      terrain: true,
      blocks: true,
      block_breaking: true,
      player_appearances: true,
      player_character_ids: true,
      player_character_names: true,
      mobs: true,
      projectiles: true,
      structure_sites: true,
      mob_spawning: true,
      mob_despawning: true,
      inventory_on_death: true,
      dungeon_portals: true,
      building: true,
      pvp: true,
      dungeon_portal_sites: true,
      ground_friction: true,
      air_friction: true,
      atmosphere: true,
      weather: true,
      player_inventories: true,
      player_equipment: true,
      dropped_items: true,
      player_stats: true,
      player_skills: true,
      player_resume_states: true,
    })
    .strict();
  return lorahworldServerGameStateSchema;
}

export default createLorahworldGameStateSchema;

export type ILorahworldServerGameState = zod.infer<
  ReturnType<typeof createLorahworldGameStateSchema>
>;
