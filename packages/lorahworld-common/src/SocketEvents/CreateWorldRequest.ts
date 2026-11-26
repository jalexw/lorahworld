// CreateWorldRequest.ts
//
// The admin `createWorld` command: store a brand new world with the terrain
// generator and settings the admin chose — from the admin worlds page's
// "Create world" dialog, without anyone having to travel there. Sent as
// positional socket arguments (`createWorld(request, ack)`) but validated as
// this object, so the server never trusts the argument. The whole exchange is
// the acknowledgement, which is a refusal for players that are not admins.
//
// The request is a world definition minus what the server owns: the clock
// starts at creation (`time_epoch_ms` is stamped by the server, with no time
// override) and the id must be new. Any registered terrain generator may be
// named — the public world generators and the test world fixtures alike, so
// an admin can spin up a copy of a test world under an id of their choosing.
// The world's id seeds its terrain, so two worlds made with the same seeded
// generator under different ids roll different landscapes (test world
// fixtures ignore the seed and always lay out the same scene).
//
// Creating a world only stores its row: no worker starts until a player
// joins it (`/world <id>` or a portal), exactly like any other unloaded
// world.

import {
  createDungeonPortalsSettingSchema,
  createBuildingSettingSchema,
  createPvpSettingSchema,
  createInventoryOnDeathSettingSchema,
  createMobDespawningSettingSchema,
  createMobSpawningSettingSchema,
  createWorldDefinitionSchema,
  createWorldIdSchema,
  createWorldNameSchema,
} from "@/WorldDefinition";
import { createTerrainGeneratorIdSchema } from "@/Terrain/TerrainGeneratorId";
import { createAtmosphereTypeIdSchema } from "@/Atmosphere/AtmosphereType";
import { createMovementFrictionCoefficientSchema } from "@/physics/MovementFriction";
import type { z as zod } from "zod";

/**
 * What a newly created world's id may contain: letters, digits, `-` and `_`.
 * Stricter than stored world ids in general, so every world made this way can
 * be named in a chat command (`/world <id>`) and on a portal.
 */
export const CREATED_WORLD_ID_PATTERN: RegExp = /^[A-Za-z0-9_-]+$/;

export function createCreateWorldRequestSchema(z: typeof zod) {
  return z
    .object({
      id: createWorldIdSchema(z)
        .regex(
          CREATED_WORLD_ID_PATTERN,
          "World ID may only contain letters, digits, '-' and '_'.",
        )
        .describe("Id of the new world; must not be taken. Seeds its terrain."),
      name: createWorldNameSchema(z).describe("Human-readable world name."),
      terrain_generator: createTerrainGeneratorIdSchema(z).describe(
        "Id of the registered terrain generator (a world generator or a test world fixture) the world is generated with, for life.",
      ),
      atmosphere: createAtmosphereTypeIdSchema(z).describe(
        "The world's atmosphere type (sky, fog, light and the weather it can have).",
      ),
      mob_spawning: createMobSpawningSettingSchema(z).describe(
        "Which mobs spawn in the world ('standard', 'peaceful' or 'no-mobs').",
      ),
      mob_despawning: createMobDespawningSettingSchema(z).describe(
        "Whether mobs left far from every player despawn ('distant') or stay until killed ('never').",
      ),
      inventory_on_death: createInventoryOnDeathSettingSchema(z).describe(
        "What a killed player's inventory does ('keep_all', 'drop_all' or 'keep_equipment').",
      ),
      dungeon_portals: createDungeonPortalsSettingSchema(z).describe(
        "Whether rifts to dungeons open near the world's players ('enabled' or 'disabled').",
      ),
      building: createBuildingSettingSchema(z).describe(
        "Whether players may change the world's blocks — place, break, till, sow ('enabled' or 'disabled').",
      ),
      pvp: createPvpSettingSchema(z).describe(
        "Whether players may hurt each other in the world ('enabled' or 'disabled').",
      ),
      ground_friction: createMovementFrictionCoefficientSchema(z).describe(
        "Per-second friction on players' horizontal velocity on the ground (0 = frictionless).",
      ),
      air_friction: createMovementFrictionCoefficientSchema(z).describe(
        "Per-second friction on players' horizontal velocity while airborne (0 = frictionless).",
      ),
    })
    .strict();
}

export type CreateWorldRequest = zod.infer<
  ReturnType<typeof createCreateWorldRequestSchema>
>;

/**
 * Acknowledgement of a `createWorld` command: the stored world, or a refusal
 * (with a reason the caller can show the admin) when the requester is not an
 * admin, the id is taken or mid-deletion, or the terrain generator is not
 * registered.
 */
export function createCreateWorldResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        world: createWorldDefinitionSchema(z).describe(
          "The newly stored world's definition.",
        ),
      })
      .strict(),
    z
      .object({
        ok: z.literal(false),
        reason: z.string().min(1),
      })
      .strict(),
  ]);
}

export type CreateWorldResponse = zod.infer<
  ReturnType<typeof createCreateWorldResponseSchema>
>;
