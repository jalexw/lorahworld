import type { z as zod } from "zod";
import { createPartyNoticeSchema } from "@/Parties";

/**
 * Something that happened to a party (see `@/Parties` PartyNotice), for
 * the chat to word: to the party's members, and to the player an
 * invitation is for. What the party is afterwards arrives as a
 * `partyUpdated`.
 */
export function createAnnouncePartyNoticeEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("partyNotice"),
      server_timestamp: z.number().nonnegative(),
      notice: createPartyNoticeSchema(z),
    })
    .required({
      type: true,
      server_timestamp: true,
      notice: true,
    })
    .strict();
}

export type AnnouncePartyNoticeEvent = zod.infer<
  ReturnType<typeof createAnnouncePartyNoticeEventSchema>
>;
