import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createNpcIdSchema } from "@/Npcs/ServerNpcState";
import { MAX_DIALOG_CHOICES } from "@/Npcs/dialog/DialogDefinition";

/**
 * Where a player's conversation with an NPC stands — to that player only:
 * the node of the NPC's dialog they are shown (its words come from the
 * NPC type's dialog, `@/Npcs`) and the indices of the replies they are
 * offered; or `node_id` null, the talk is over (they picked a reply that
 * ends it, or walked out of earshot).
 */
export function createAnnounceNpcDialogEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("npcDialog"),
      world: createWorldIdSchema(z),
      npc_id: createNpcIdSchema(z),
      node_id: z.string().min(1).max(64).nullable(),
      choices: z.array(z.number().int().min(0).lt(MAX_DIALOG_CHOICES)),
      server_tick: z.number().nonnegative().int(),
    })
    .strict();
}

export type AnnounceNpcDialogEvent = zod.infer<
  ReturnType<typeof createAnnounceNpcDialogEventSchema>
>;
