import type { z as zod } from "zod";
import {
  createPlayerAppearanceDefinitionSchema,
  createUsernameSchema,
} from "./player";
import { createWorldIdSchema } from "./WorldDefinition";

export function createJoinGameRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("join"),
      uid: z.string().uuid()
    })
    .required({
      type: true,
      uid: true
    })
    .strict();
}

export type JoinGameRequest = zod.infer<
  ReturnType<typeof createJoinGameRequestSchema>
>;

export function createAnnouncePlayerJoinedEvent(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerJoined"),
      username: z.string(),
      appearance: createPlayerAppearanceDefinitionSchema(z),
    })
    .required({
      type: true,
      username: true,
      appearance: true,
    })
    .strict();
}

export type AnnouncePlayerJoinedEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerJoinedEvent>
>;

export function createAnnouncePlayerSpawnScheduledEvent(z: typeof zod) {
  const positionSchema = z.tuple([z.number(), z.number(), z.number()]);
  const usernameSchema = createUsernameSchema(z);

  return z
    .object({
      type: z.literal("playerSpawnScheduled"),
      username: usernameSchema,
      world: createWorldIdSchema(z),
      spawn_location: positionSchema,
      spawn_time: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      username: true,
      world: true,
      spawn_location: true,
      spawn_time: true,
    })
    .strict();
}

export type AnnouncePlayerSpawnScheduledEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerSpawnScheduledEvent>
>;

export function createAnnouncePlayerSpawnedEvent(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerSpawned"),
      username: createUsernameSchema(z),
      world: createWorldIdSchema(z),
      spawn_location: z.tuple([z.number(), z.number(), z.number()]),
      spawn_time: z.number().nonnegative().int(),
      spawn_timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      username: true,
      world: true,
      spawn_location: true,
      spawn_time: true,
      spawn_timestamp: true,
    })
    .strict();
}

export type AnnouncePlayerSpawnedEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerSpawnedEvent>
>;
