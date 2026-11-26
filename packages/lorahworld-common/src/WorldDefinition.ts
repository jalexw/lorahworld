import type { z as zod } from "zod";
import { createTerrainGeneratorIdSchema } from "@/Terrain/TerrainGeneratorId";
import {
  createMovementFrictionCoefficientSchema,
  DEFAULT_AIR_FRICTION,
  DEFAULT_GROUND_FRICTION,
} from "@/physics/MovementFriction";
import { createAtmosphereTypeIdSchema } from "@/Atmosphere/AtmosphereType";

export const MAX_WORLD_ID_LENGTH: number = 32 as const;
export const MAX_WORLD_NAME_LENGTH: number = 32 as const;

export function createWorldIdSchema(z: typeof zod) {
  return z.string()
    .min(1, "World ID must be at least 1 character long.")
    .max(MAX_WORLD_ID_LENGTH, `World ID must not exceed ${MAX_WORLD_ID_LENGTH} characters.`);
}

export type WorldId = zod.infer<ReturnType<typeof createWorldIdSchema>>;

export function createWorldNameSchema(z: typeof zod) {
  return z.string()
    .min(1, "World name must be at least 1 character long.")
    .max(MAX_WORLD_NAME_LENGTH, `World name must not exceed ${MAX_WORLD_NAME_LENGTH} characters.`);
}

/**
 * Per-world mob spawning setting — which mobs a world lets in (see
 * `MOB_SPAWNING_TEMPERAMENTS` in `@/Combat/mob-spawn-pool`):
 * - "standard": every mob — monsters in the dark, animals by day — spawns
 *   near living players on the normal interval, and structures post their
 *   garrisons.
 * - "peaceful": only the passive animals — the world stays free of
 *   damage-dealing mobs (bears included), but deer and rabbits still
 *   graze in it.
 * - "no-mobs": nothing ever spawns at all, animals included — e.g. so e2e
 *   tests and screenshots can exercise other mechanics undisturbed.
 */
export const MOB_SPAWNING_SETTINGS = [
  "standard",
  "peaceful",
  "no-mobs",
] as const satisfies readonly string[];

export type MobSpawningSetting = (typeof MOB_SPAWNING_SETTINGS)[number];

export const DEFAULT_MOB_SPAWNING_SETTING =
  "standard" as const satisfies MobSpawningSetting;

export function isValidMobSpawningSetting(
  val: string,
): val is MobSpawningSetting {
  return (
    MOB_SPAWNING_SETTINGS satisfies readonly string[] as readonly string[]
  ).includes(val);
}

export function createMobSpawningSettingSchema(z: typeof zod) {
  return z.enum(MOB_SPAWNING_SETTINGS);
}

/**
 * Per-world mob despawning setting:
 * - "distant": a mob that stays farther than `MOB_DESPAWN_DISTANCE` from
 *   every player for `MOB_DESPAWN_AFTER_SECONDS` is removed, freeing its slot
 *   under the mob cap for a spawn near whoever is actually playing — the
 *   right call for a roaming overworld.
 * - "never": mobs stay until they are killed, however far players roam —
 *   for dungeon-style worlds where clearing every monster is the point.
 */
export const MOB_DESPAWNING_SETTINGS = [
  "distant",
  "never",
] as const satisfies readonly string[];

export type MobDespawningSetting = (typeof MOB_DESPAWNING_SETTINGS)[number];

export const DEFAULT_MOB_DESPAWNING_SETTING =
  "distant" as const satisfies MobDespawningSetting;

export function isValidMobDespawningSetting(
  val: string,
): val is MobDespawningSetting {
  return (
    MOB_DESPAWNING_SETTINGS satisfies readonly string[] as readonly string[]
  ).includes(val);
}

export function createMobDespawningSettingSchema(z: typeof zod) {
  return z.enum(MOB_DESPAWNING_SETTINGS);
}

/**
 * Per-world rule for what happens to a player's inventory when they die:
 * - "keep_all": nothing is lost; the player respawns with everything.
 * - "drop_all": every stack spills out where the player fell, to be picked
 *   up again (by anyone) before it expires like any other drop.
 * - "keep_equipment": blocks, food and other resources spill out, but gear —
 *   weapons, tools and spell foci (see `Inventory/equipment.ts`) — stays in
 *   the player's pockets.
 */
export const INVENTORY_ON_DEATH_SETTINGS = [
  "keep_all",
  "drop_all",
  "keep_equipment",
] as const satisfies readonly string[];

export type InventoryOnDeathSetting =
  (typeof INVENTORY_ON_DEATH_SETTINGS)[number];

export const DEFAULT_INVENTORY_ON_DEATH_SETTING =
  "keep_all" as const satisfies InventoryOnDeathSetting;

export function isValidInventoryOnDeathSetting(
  val: string,
): val is InventoryOnDeathSetting {
  return (
    INVENTORY_ON_DEATH_SETTINGS satisfies readonly string[] as readonly string[]
  ).includes(val);
}

export function createInventoryOnDeathSettingSchema(z: typeof zod) {
  return z.enum(INVENTORY_ON_DEATH_SETTINGS);
}

/**
 * Per-world dungeon portal setting — whether rifts to dungeons (see
 * `@/Dungeons`) tear open near the players now and then:
 * - "enabled": every so often a rift opens a short walk from a player and
 *   stands open for a while; stepping through it creates (on the first
 *   entry) and enters a dungeon world of its own.
 * - "disabled": no rifts open, and switching to it closes any standing
 *   open. Dungeon worlds themselves and the test worlds are always
 *   disabled.
 */
export const DUNGEON_PORTALS_SETTINGS = [
  "enabled",
  "disabled",
] as const satisfies readonly string[];

export type DungeonPortalsSetting = (typeof DUNGEON_PORTALS_SETTINGS)[number];

export const DEFAULT_DUNGEON_PORTALS_SETTING =
  "enabled" as const satisfies DungeonPortalsSetting;

export function isValidDungeonPortalsSetting(
  val: string,
): val is DungeonPortalsSetting {
  return (
    DUNGEON_PORTALS_SETTINGS satisfies readonly string[] as readonly string[]
  ).includes(val);
}

export function createDungeonPortalsSettingSchema(z: typeof zod) {
  return z.enum(DUNGEON_PORTALS_SETTINGS);
}

/**
 * Per-world building setting — whether players may change the world's
 * blocks:
 * - "enabled": players place and break blocks, till and sow (the
 *   overworld).
 * - "disabled": nobody places or breaks a block, tills or sows; chests
 *   still open and ripe crops still harvest. Dungeon worlds are created
 *   with it, which is what keeps their walls standing — their blocks are
 *   ordinary blocks anywhere else. (A block that must never break
 *   whatever the world allows, like a rift, is `unbreakable` instead.)
 */
export const BUILDING_SETTINGS = [
  "enabled",
  "disabled",
] as const satisfies readonly string[];

export type BuildingSetting = (typeof BUILDING_SETTINGS)[number];

export const DEFAULT_BUILDING_SETTING =
  "enabled" as const satisfies BuildingSetting;

export function isValidBuildingSetting(val: string): val is BuildingSetting {
  return (
    BUILDING_SETTINGS satisfies readonly string[] as readonly string[]
  ).includes(val);
}

export function createBuildingSettingSchema(z: typeof zod) {
  return z.enum(BUILDING_SETTINGS);
}

/**
 * Per-world PvP setting — whether players may hurt each other:
 * - "enabled": a player's melee strikes and damaging projectiles (arrows,
 *   fireballs, …) wound the other players they hit, as they wound mobs.
 * - "disabled": players never hurt each other — a strike passes over
 *   them and a damaging projectile flies straight through them. Monsters
 *   still hurt players, and healing and buffing projectiles still land on
 *   them.
 */
export const PVP_SETTINGS = [
  "enabled",
  "disabled",
] as const satisfies readonly string[];

export type PvpSetting = (typeof PVP_SETTINGS)[number];

export const DEFAULT_PVP_SETTING = "enabled" as const satisfies PvpSetting;

export function isValidPvpSetting(val: string): val is PvpSetting {
  return (
    PVP_SETTINGS satisfies readonly string[] as readonly string[]
  ).includes(val);
}

export function createPvpSettingSchema(z: typeof zod) {
  return z.enum(PVP_SETTINGS);
}

/**
 * Per-world movement friction, per second (see `physics/MovementFriction.ts`):
 * how quickly a player's horizontal velocity bleeds away while they stand on
 * the ground and while they are airborne. Lower is slipperier; 0 is
 * frictionless. Together they set a player's top speed (the movement force
 * balances against friction) and how much speed they keep when a slope or a
 * jump takes them off the ground. Players' own `friction_multiplier` scales
 * these, which is how a spell can make one player frictionless.
 */
export function createWorldMovementFrictionSchema(z: typeof zod) {
  return z
    .object({
      ground_friction: createMovementFrictionCoefficientSchema(z).describe(
        "Per-second friction applied to a player's horizontal velocity while they are on the ground (0 = frictionless).",
      ),
      air_friction: createMovementFrictionCoefficientSchema(z).describe(
        "Per-second friction applied to a player's horizontal velocity while they are airborne (0 = frictionless).",
      ),
    })
    .required({
      ground_friction: true,
      air_friction: true,
    })
    .strict();
}

export type WorldMovementFriction = zod.infer<
  ReturnType<typeof createWorldMovementFrictionSchema>
>;

export const DEFAULT_WORLD_MOVEMENT_FRICTION: Readonly<WorldMovementFriction> =
  Object.freeze({
    ground_friction: DEFAULT_GROUND_FRICTION,
    air_friction: DEFAULT_AIR_FRICTION,
  });

/**
 * The last time a world's clock was manually set by an admin (the `setTime`
 * command). Recorded instead of rewriting the world's original time epoch, so
 * a world always knows both when its clock started and when it was last
 * overridden. See `resolveWorldTimeEpochMs` in `WorldTime.ts`.
 */
export function createWorldTimeOverrideSchema(z: typeof zod) {
  return z
    .object({
      phase: z
        .number()
        .min(0)
        .max(1)
        .describe(
          "Daylight cycle phase the world's time was set to (0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 = midnight).",
        ),
      applied_at_ms: z
        .number()
        .nonnegative()
        .describe("Unix timestamp (ms) the override was applied at."),
      applied_by_uid: z
        .string()
        .min(1)
        .nullable()
        .describe("uid of the admin that applied the override, when known."),
    })
    .required({
      phase: true,
      applied_at_ms: true,
      applied_by_uid: true,
    })
    .strict();
}

export type WorldTimeOverride = zod.infer<
  ReturnType<typeof createWorldTimeOverrideSchema>
>;

export function createWorldDefinitionSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("world-definition"),
      id: createWorldIdSchema(z),
      name: createWorldNameSchema(z),
      terrain_generator: createTerrainGeneratorIdSchema(z),
      time_epoch_ms: z
        .number()
        .nonnegative()
        .describe(
          "Unix timestamp (ms) the world's clock started at — the world's creation time (setTime records an override rather than rewriting this); world time is real time elapsed since this epoch.",
        ),
      time_override: createWorldTimeOverrideSchema(z)
        .nullable()
        .describe(
          "The last manual override of this world's clock, or null if its time has never been set.",
        ),
      mob_spawning: createMobSpawningSettingSchema(z).describe(
        "Which mobs spawn in this world: 'standard' spawns every mob near living players on the normal interval, 'peaceful' only the passive animals (the world stays free of damage-dealing mobs), 'no-mobs' none at all.",
      ),
      mob_despawning: createMobDespawningSettingSchema(z).describe(
        "Whether mobs left far from every player despawn: 'distant' removes them after a while (overworld), 'never' keeps them until killed (dungeon-style worlds that must be cleared).",
      ),
      inventory_on_death: createInventoryOnDeathSettingSchema(z).describe(
        "What happens to a player's inventory when they die: 'keep_all' loses nothing, 'drop_all' drops every stack where they fell, 'keep_equipment' drops blocks and resources but keeps weapons, tools and spell foci.",
      ),
      ground_friction: createMovementFrictionCoefficientSchema(z).describe(
        "Per-second friction on players' horizontal velocity while on the ground (0 = frictionless); see createWorldMovementFrictionSchema.",
      ),
      air_friction: createMovementFrictionCoefficientSchema(z).describe(
        "Per-second friction on players' horizontal velocity while airborne (0 = frictionless); see createWorldMovementFrictionSchema.",
      ),
      atmosphere: createAtmosphereTypeIdSchema(z).describe(
        "The world's atmosphere type (see Atmosphere/AtmosphereType.ts): 'overworld' has an open sky following the day/night cycle with clear, cloudy, foggy, rainy and stormy weather; 'fair' is the same sky that only ever turns partly cloudy; 'cavern' is a dark cave everywhere with no daylight and no weather.",
      ),
      dungeon_portals: createDungeonPortalsSettingSchema(z).describe(
        "Whether rifts to dungeons open near players in this world: 'enabled' opens one now and then (each leads to a dungeon world created on the first entry), 'disabled' never does.",
      ),
      building: createBuildingSettingSchema(z).describe(
        "Whether players may change this world's blocks: 'enabled' lets them place and break blocks, till and sow; 'disabled' (a dungeon world's) lets nobody.",
      ),
      pvp: createPvpSettingSchema(z).describe(
        "Whether players may hurt each other in this world: 'enabled' lets their strikes and damaging projectiles wound other players; 'disabled' lets them pass through.",
      ),
    })
    .required({
      type: true,
      id: true,
      name: true,
      terrain_generator: true,
      time_epoch_ms: true,
      time_override: true,
      mob_spawning: true,
      mob_despawning: true,
      inventory_on_death: true,
      ground_friction: true,
      air_friction: true,
      atmosphere: true,
      dungeon_portals: true,
      building: true,
      pvp: true,
    })
    .strict();
}

export type WorldDefinition = zod.infer<ReturnType<typeof createWorldDefinitionSchema>>;

export const DEFAULT_WORLD_ID = "lorahworld" as const;
