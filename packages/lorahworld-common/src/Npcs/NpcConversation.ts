// NpcConversation.ts
//
// A player in conversation with an NPC (`state.npc_conversations`, by uid):
// which NPC, and the node of its dialog the player was last shown — the
// only node a reply is taken for. Begun by `talkToNpc`, moved on by
// `chooseDialogOption`, gone once the talk ends, the player walks out of
// earshot or leaves.

import type { z as zod } from "zod";
import { createNpcIdSchema } from "./ServerNpcState";

export function createNpcConversationSchema(z: typeof zod) {
  return z
    .object({
      npc_id: createNpcIdSchema(z),
      node_id: z.string().min(1).max(64),
    })
    .required({ npc_id: true, node_id: true })
    .strict();
}

export type NpcConversation = zod.infer<ReturnType<typeof createNpcConversationSchema>>;
