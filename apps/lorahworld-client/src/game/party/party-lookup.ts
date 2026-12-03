// party-lookup.ts
//
// Questions the client asks of the local player's party (pure): who is in
// it, where a player stands with it, which member or invitation a name
// typed in the chat means — names in any case, and with their spaces, the
// way /msg matches them.

import type { PartyInviteView, PartyMemberView, PartyView } from "@lorahworld/common/Parties";

/** The uids of the party's members besides `self_uid` (empty outside a party). */
export function listOtherPartyMemberUids(
  party: PartyView | null,
  self_uid: string,
): ReadonlySet<string> {
  return new Set(
    (party?.members ?? []).flatMap((member) => (member.uid === self_uid ? [] : [member.uid])),
  );
}

const sameName = (a: string, b: string): boolean =>
  a.trim().localeCompare(b.trim(), undefined, { sensitivity: "base" }) === 0;

/** A player's place in the local player's party: in it, invited, or neither. */
export type TPartyStanding = "member" | "invited" | null;

/** Where `uid` stands with the party. */
export function partyStandingOf(party: PartyView | null, uid: string): TPartyStanding {
  if (party?.members.some((member) => member.uid === uid)) {
    return "member";
  }
  if (party?.invited.some((invited) => invited.uid === uid)) {
    return "invited";
  }
  return null;
}

/** The member a typed name means, in any case. */
export function findPartyMemberByName(
  party: PartyView | null,
  name: string,
): PartyMemberView | undefined {
  return party?.members.find((member) => sameName(member.character_name, name));
}

export type TPartyInviteChoice =
  | { ok: true; invite: PartyInviteView }
  | { ok: false; reason: "none" | "unknown" | "ambiguous" };

/**
 * The invitation `/party accept [name]` answers: the one from the player
 * named (the inviter), or — no name given — the only one there is.
 */
export function choosePartyInvite(
  invites: readonly PartyInviteView[],
  from_name: string,
): TPartyInviteChoice {
  if (invites.length === 0) {
    return { ok: false, reason: "none" };
  }
  if (from_name.trim() === "") {
    const only: PartyInviteView | undefined = invites.length === 1 ? invites[0] : undefined;
    return only ? { ok: true, invite: only } : { ok: false, reason: "ambiguous" };
  }
  const named: PartyInviteView | undefined = invites.find((invite) =>
    sameName(invite.from.character_name, from_name),
  );
  return named ? { ok: true, invite: named } : { ok: false, reason: "unknown" };
}

/** "Lorah and Wren", "Lorah, Wren and Bram": names run together for a chat line. */
export function joinNames(names: readonly string[]): string {
  if (names.length <= 1) {
    return names[0] ?? "";
  }
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
