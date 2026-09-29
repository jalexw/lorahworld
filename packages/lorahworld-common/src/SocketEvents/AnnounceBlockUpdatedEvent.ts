import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createWorldBlockDefinitionSchema } from "@/Blocks/Block";

/**
 * A block changed in place: a growing block moved to another growth stage
 * (a crop grew, a bee hive filled, or a harvest started it over — see
 * `@/Farming`). `block` is the block as it now stands; clients replace the
 * cell's block with it. `by_uid` names the harvesting player, or is null
 * when the world itself did it (growth).
 */
export function createAnnounceBlockUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("blockUpdated"),
      world: createWorldIdSchema(z),
      block: createWorldBlockDefinitionSchema(z),
      by_uid: z.string().uuid().nullable(),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      world: true,
      block: true,
      by_uid: true,
      server_tick: true,
      server_timestamp: true,
    })
    .strict();
}

export type AnnounceBlockUpdatedEvent = zod.infer<
  ReturnType<typeof createAnnounceBlockUpdatedEventSchema>
>;
