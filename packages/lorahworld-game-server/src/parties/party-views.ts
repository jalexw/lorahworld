// party-views.ts
//
// Where a player stands with parties, as the `partyUpdated` they are sent:
// their party (members in join order, where each is playing, who is away,
// whom it invited) and the invitations out to them.

import type { AnnouncePartyUpdatedEvent } from "@lorahworld/common/SocketEvents";
import type { PartyInviteView, PartyView } from "@lorahworld/common/Parties";
import { asPartyPlayer, type IParty } from "./party-book-types";
import type { PartyBook } from "./PartyBook";

/** The world a player is playing in, when others may know it; null otherwise. */
export type TPartyMemberWorld = (uid: string) => string | null;

export function buildPartyView(party: IParty, worldOf: TPartyMemberWorld): PartyView {
  return {
    party_id: party.party_id,
    leader_uid: party.leader_uid,
    members: party.members.map((member) => {
      const online: boolean = member.away_since === null;
      const world: string | null = online ? worldOf(member.uid) : null;
      return {
        uid: member.uid,
        character_name: member.character_name,
        ...(world !== null ? { world } : {}),
        online,
      };
    }),
    invited: party.invites.map(asPartyPlayer),
  };
}

export function buildPartyUpdatedEvent(
  book: PartyBook,
  uid: string,
  worldOf: TPartyMemberWorld,
): AnnouncePartyUpdatedEvent {
  const party: IParty | undefined = book.getPartyOf(uid);
  const invites: PartyInviteView[] = book.listInvitesTo(uid).map(({ party: inviting, invite }) => ({
    party_id: inviting.party_id,
    from: invite.from,
    member_count: inviting.members.length,
  }));
  return {
    type: "partyUpdated",
    party: party ? buildPartyView(party, worldOf) : null,
    invites,
  };
}
