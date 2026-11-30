import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createActiveQuestSchema } from "@/Quests/QuestLog";
import { questIds } from "@/Quests/QuestId";

/**
 * A player's quest log, whole, to that player alone (see `@/Quests`): the
 * quests they have taken on, in the order taken, each with its counted
 * progress (a gathering quest's is what they carry, which the client
 * counts itself), and the quests they have handed in. Sent on arriving in
 * a world and whenever it changes — a quest taken on, counted, handed in
 * or given up.
 */
export function createAnnounceQuestLogEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("questLog"),
      world: createWorldIdSchema(z),
      active: z.array(createActiveQuestSchema(z)),
      completed: z.array(z.enum(questIds)),
      server_tick: z.number().nonnegative().int(),
    })
    .required({ type: true, world: true, active: true, completed: true, server_tick: true })
    .strict();
}

export type AnnounceQuestLogEvent = zod.infer<ReturnType<typeof createAnnounceQuestLogEventSchema>>;
