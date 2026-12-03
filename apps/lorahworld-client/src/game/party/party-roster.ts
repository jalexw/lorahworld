// party-roster.ts
//
// Where the local player stands with parties, in words (pure): what a bare
// `/party` prints — their party's members with the leader and the away
// marked and where each plays, whom it invited, and the invitations
// waiting on them.

import { MAX_PARTY_SIZE, type PartyInviteView, type PartyMemberView, type PartyView } from "@lorahworld/common/Parties";
import { describeWorld } from "@/game/hud/players/player-list";
import { joinNames } from "./party-lookup";

/** Where a member is, from the local player's world: null when it goes unsaid. */
export function describePartyMemberWhereabouts(
  member: PartyMemberView,
  local_world: string | null,
): string | null {
  if (!member.online) {
    return "away";
  }
  if (member.world === undefined) {
    return null;
  }
  return member.world === local_world ? "here" : `in ${describeWorld(member.world)}`;
}

function describeMember(
  party: PartyView,
  member: PartyMemberView,
  self_uid: string,
  local_world: string | null,
): string {
  const notes: string[] = [];
  if (member.uid === party.leader_uid) {
    notes.push("leader");
  }
  if (member.uid !== self_uid) {
    const where: string | null = describePartyMemberWhereabouts(member, local_world);
    if (where !== null) {
      notes.push(where);
    }
  }
  const name: string = member.uid === self_uid ? "you" : member.character_name;
  return notes.length > 0 ? `${name} (${notes.join(", ")})` : name;
}

/** "Lorah (a party of 2)": an invitation, as its line names it. */
export function describePartyInvite(invite: PartyInviteView): string {
  return `${invite.from.character_name} (a party of ${invite.member_count})`;
}

/** The lines a bare `/party` prints. */
export function describePartyRoster(
  party: PartyView | null,
  invites: readonly PartyInviteView[],
  self_uid: string,
  local_world: string | null,
): string[] {
  const lines: string[] = [];
  if (party === null) {
    lines.push("You're not in a party. /invite <player> forms one around you.");
  } else {
    const members: string[] = party.members.map((member) =>
      describeMember(party, member, self_uid, local_world),
    );
    lines.push(`Your party (${party.members.length}/${MAX_PARTY_SIZE}): ${joinNames(members)}.`);
    if (party.invited.length > 0) {
      lines.push(`Invited: ${joinNames(party.invited.map((invited) => invited.character_name))}.`);
    }
    lines.push("/p <message> talks to the party · /party leave leaves it.");
  }
  if (invites.length > 0) {
    lines.push(
      `Invitations from ${joinNames(invites.map(describePartyInvite))} — /party accept or /party decline${invites.length > 1 ? " <name>" : ""}.`,
    );
  }
  return lines;
}
