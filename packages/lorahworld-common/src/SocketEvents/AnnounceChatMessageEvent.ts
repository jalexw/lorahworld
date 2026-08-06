import { createCharacterNameSchema } from "@/player";
import type { z as zod } from "zod";
import { CHAT_MESSAGE_MAX_LENGTH } from "./SendChatMessageRequest";

/**
 * A chat message relayed by the server to every connected player, attributed
 * to the character the sending player joined their world with.
 */
export function createAnnounceChatMessageEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("chatMessage"),
      server_timestamp: z.number().nonnegative(),
      uid: z.string().uuid(),
      character_id: z.string().uuid(),
      character_name: createCharacterNameSchema(z),
      message: z.string().min(1).max(CHAT_MESSAGE_MAX_LENGTH),
    })
    .required({
      type: true,
      server_timestamp: true,
      uid: true,
      character_id: true,
      character_name: true,
      message: true,
    })
    .strict();
}

export type AnnounceChatMessageEvent = zod.infer<
  ReturnType<typeof createAnnounceChatMessageEventSchema>
>;
