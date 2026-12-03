// PartyNotice.ts
//
// Something that happened to a party, told to its members (and to the
// player an invitation is for) as a `partyNotice` so their chat can say
// so: an invitation sent, answered or lapsed, a member joining, leaving,
// removed, away and back, the lead passing on, the party breaking up.
// What the party *is* afterwards comes separately, as a `partyUpdated`;
// a notice only words the change.

import type { z as zod } from "zod";
import { createPartyPlayerSchema, type PartyPlayer } from "./PartyView";
import { PARTY_OFFLINE_GRACE_MS } from "./party-rules";

export function createPartyNoticeSchema(z: typeof zod) {
  const player = createPartyPlayerSchema(z);
  return z.discriminatedUnion("kind", [
    // To the player invited
    z.object({ kind: z.literal("invite_received"), from: player }).strict(),
    // The rest to the party's members
    z.object({ kind: z.literal("invited"), who: player, by: player }).strict(),
    z.object({ kind: z.literal("invite_declined"), who: player }).strict(),
    z.object({ kind: z.literal("invite_lapsed"), who: player }).strict(),
    z.object({ kind: z.literal("joined"), who: player }).strict(),
    z.object({ kind: z.literal("left"), who: player }).strict(),
    z.object({ kind: z.literal("removed"), who: player, by: player }).strict(),
    z.object({ kind: z.literal("leader"), who: player }).strict(),
    z.object({ kind: z.literal("away"), who: player }).strict(),
    z.object({ kind: z.literal("back"), who: player }).strict(),
    z.object({ kind: z.literal("dropped"), who: player }).strict(),
    // To the last member left, as the party breaks up around them
    z.object({ kind: z.literal("disbanded") }).strict(),
  ]);
}

export type PartyNotice = zod.infer<ReturnType<typeof createPartyNoticeSchema>>;

export type PartyNoticeKind = PartyNotice["kind"];

/** "You" for the reader, their character's name for anyone else. */
function name(player: PartyPlayer, self_uid: string | null): string {
  return player.uid === self_uid ? "You" : player.character_name;
}

/**
 * The chat line for a notice, as the player `self_uid` reads it ("You
 * joined the party." to the joiner, "Wren joined the party." to the rest).
 */
export function describePartyNotice(notice: PartyNotice, self_uid: string | null): string {
  switch (notice.kind) {
    case "invite_received":
      return `${notice.from.character_name} invited you to their party. Open the Players list (O) to answer, or type /party accept.`;
    case "invited":
      return notice.by.uid === self_uid
        ? `You invited ${notice.who.character_name} to the party.`
        : `${notice.by.character_name} invited ${notice.who.character_name} to the party.`;
    case "invite_declined":
      return `${notice.who.character_name} declined the invitation.`;
    case "invite_lapsed":
      return `The invitation to ${notice.who.character_name} lapsed unanswered.`;
    case "joined":
      return `${name(notice.who, self_uid)} joined the party.`;
    case "left":
      return `${name(notice.who, self_uid)} left the party.`;
    case "removed":
      if (notice.who.uid === self_uid) {
        return `${notice.by.character_name} removed you from the party.`;
      }
      return `${name(notice.by, self_uid)} removed ${notice.who.character_name} from the party.`;
    case "leader":
      return notice.who.uid === self_uid
        ? "You now lead the party."
        : `${notice.who.character_name} now leads the party.`;
    case "away":
      return `${notice.who.character_name} lost their connection; they keep their place for ${Math.round(PARTY_OFFLINE_GRACE_MS / 60_000)} minutes.`;
    case "back":
      return `${notice.who.character_name} is back.`;
    case "dropped":
      return `${notice.who.character_name} was away too long and left the party.`;
    case "disbanded":
      return "The party disbanded.";
  }
}
