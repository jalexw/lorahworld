import type { z as zod } from "zod";
import { CHAT_MESSAGE_MAX_LENGTH } from "./SendChatMessageRequest";

/**
 * A message from the server itself (not from any player's character), sent
 * to every connected player — an admin's `/announce`, for one. Clients show
 * it in the chat marked as coming from the server.
 */
export function createAnnounceServerMessageEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("serverMessage"),
      server_timestamp: z.number().nonnegative(),
      message: z.string().min(1).max(CHAT_MESSAGE_MAX_LENGTH),
    })
    .strict();
}

export type AnnounceServerMessageEvent = zod.infer<
  ReturnType<typeof createAnnounceServerMessageEventSchema>
>;
