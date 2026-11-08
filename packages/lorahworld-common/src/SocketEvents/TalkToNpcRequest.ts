import type { z as zod } from "zod";
import { createNpcIdSchema } from "@/Npcs/ServerNpcState";

/**
 * Client → server request to talk to an NPC (a right click, or the touch
 * Use button, on one within reach): begins a conversation at the node of
 * the NPC's dialog that fits the player (see `@/Npcs`) — or begins it
 * afresh, if they were already talking. The player hears the node as an
 * `npcDialog`. Stamped with the authenticated uid by the server; ignored
 * for the dead, a spectator, an NPC not in the world and one out of
 * earshot (`NPC_TALK_REACH`).
 */
export function createTalkToNpcRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("talkToNpc"),
      uid: z.string().uuid(),
      npc_id: createNpcIdSchema(z),
      timestamp: z.number().nonnegative(),
    })
    .required({ type: true, uid: true, npc_id: true, timestamp: true })
    .strict();
}

export type TalkToNpcRequest = zod.infer<ReturnType<typeof createTalkToNpcRequestSchema>>;
