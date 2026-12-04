// SendPartyMessageRequest.ts
//
// A message on the party's own channel (the chat's `/p`, `/party say`).
// Sent as `sendPartyMessage(request, ack)`; the server sends it to every
// connection of every member as a `partyMessage` — whichever world they
// are in — and to nobody else. Like chat, it is attributed to the
// character the sender is playing, so a socket still in the lobby cannot
// send one.

import type { z as zod } from "zod";
import { CHAT_MESSAGE_MAX_LENGTH } from "./SendChatMessageRequest";

export function createSendPartyMessageRequestSchema(z: typeof zod) {
  return z
    .object({
      message: z
        .string()
        .trim()
        .min(1, "Party messages cannot be empty!")
        .max(
          CHAT_MESSAGE_MAX_LENGTH,
          `Party messages must be at most ${CHAT_MESSAGE_MAX_LENGTH} characters long!`,
        )
        .describe("What to say to the party (trimmed)."),
    })
    .strict();
}

export type SendPartyMessageRequest = zod.infer<
  ReturnType<typeof createSendPartyMessageRequestSchema>
>;
