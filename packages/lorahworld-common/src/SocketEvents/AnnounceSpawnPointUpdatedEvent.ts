import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createBlockCellPositionSchema } from "@/Blocks/Block";

/**
 * Where a player wakes in their world, sent to that player alone: the bed
 * that is their spawn point (`position`, its cell) or none (`null` — the
 * world's spawn). Sent when they make a bed theirs (`set`), when they
 * respawn to find it gone (`bed_missing` — broken since, so they woke at
 * the world's spawn), and on joining a world where they have one
 * (`restored`).
 */
export function createAnnounceSpawnPointUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("spawnPointUpdated"),
      world: createWorldIdSchema(z),
      position: createBlockCellPositionSchema(z).nullable(),
      reason: z.enum(["set", "bed_missing", "restored"]),
      server_tick: z.number().nonnegative().int(),
    })
    .required({ type: true, world: true, position: true, reason: true, server_tick: true })
    .strict();
}

export type AnnounceSpawnPointUpdatedEvent = zod.infer<
  ReturnType<typeof createAnnounceSpawnPointUpdatedEventSchema>
>;
