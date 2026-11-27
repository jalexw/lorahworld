import type { z as zod } from "zod";
import { CHAT_MESSAGE_MAX_LENGTH } from "./SendChatMessageRequest";
import { createPrivateMessagePartySchema } from "./SendPrivateMessageRequest";

/**
 * A whisper (see `SendPrivateMessageRequest.ts`), to every connection of
 * the two players it is between — lobby tabs included — and nobody else.
 * A client tells its own whispers from the ones it receives by `from.uid`.
 */
export function createAnnouncePrivateMessageEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("privateMessage"),
      server_timestamp: z.number().nonnegative(),
      from: createPrivateMessagePartySchema(z),
      to: createPrivateMessagePartySchema(z),
      message: z.string().min(1).max(CHAT_MESSAGE_MAX_LENGTH),
    })
    .required({
      type: true,
      server_timestamp: true,
      from: true,
      to: true,
      message: true,
    })
    .strict();
}

export type AnnouncePrivateMessageEvent = zod.infer<
  ReturnType<typeof createAnnouncePrivateMessageEventSchema>
>;
