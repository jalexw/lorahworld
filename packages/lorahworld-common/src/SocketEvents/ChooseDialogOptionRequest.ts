import type { z as zod } from "zod";
import { createNpcIdSchema } from "@/Npcs/ServerNpcState";
import { MAX_DIALOG_CHOICES } from "@/Npcs/dialog/DialogDefinition";

/**
 * Client → server: the reply a player picked in their conversation with
 * an NPC — `choice` is its index in the node's `choices`, `node_id` the
 * node they were shown (a reply to any other node, one they were not
 * offered, or one picked out of earshot is refused; out of earshot ends
 * the talk). The reply's actions are done (finishing a tutorial step,
 * handing over items) and the player hears the next node as an
 * `npcDialog` — or the end of the talk. Stamped with the authenticated uid
 * by the server.
 */
export function createChooseDialogOptionRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("chooseDialogOption"),
      uid: z.string().uuid(),
      npc_id: createNpcIdSchema(z),
      node_id: z.string().min(1).max(64),
      choice: z.number().int().min(0).lt(MAX_DIALOG_CHOICES),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      npc_id: true,
      node_id: true,
      choice: true,
      timestamp: true,
    })
    .strict();
}

export type ChooseDialogOptionRequest = zod.infer<
  ReturnType<typeof createChooseDialogOptionRequestSchema>
>;
