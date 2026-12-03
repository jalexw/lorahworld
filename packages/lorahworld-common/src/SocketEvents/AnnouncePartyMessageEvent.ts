import type { z as zod } from "zod";
import { createPartyPlayerSchema } from "@/Parties";
import { CHAT_MESSAGE_MAX_LENGTH } from "./SendChatMessageRequest";

/**
 * A message on a party's channel (see `SendPartyMessageRequest.ts`), to
 * every connection of every member of the party — lobby tabs and other
 * worlds included — and nobody else.
 */
export function createAnnouncePartyMessageEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("partyMessage"),
      server_timestamp: z.number().nonnegative(),
      party_id: z.string().uuid(),
      from: createPartyPlayerSchema(z),
      message: z.string().min(1).max(CHAT_MESSAGE_MAX_LENGTH),
    })
    .required({
      type: true,
      server_timestamp: true,
      party_id: true,
      from: true,
      message: true,
    })
    .strict();
}

export type AnnouncePartyMessageEvent = zod.infer<
  ReturnType<typeof createAnnouncePartyMessageEventSchema>
>;
