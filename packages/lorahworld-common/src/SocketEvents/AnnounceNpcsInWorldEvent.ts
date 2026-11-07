import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createServerNpcStateSchema } from "@/Npcs/ServerNpcState";

/**
 * Every NPC standing in a world (see `@/Npcs`), whole: sent to each player
 * as they arrive in a world that has any. The client draws them from their
 * NPC type (look, outfit, name) and talks to them with `talkToNpc`.
 */
export function createAnnounceNpcsInWorldEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("npcsInWorld"),
      world: createWorldIdSchema(z),
      npcs: z.array(createServerNpcStateSchema(z)),
      server_tick: z.number().nonnegative().int(),
    })
    .strict();
}

export type AnnounceNpcsInWorldEvent = zod.infer<
  ReturnType<typeof createAnnounceNpcsInWorldEventSchema>
>;
