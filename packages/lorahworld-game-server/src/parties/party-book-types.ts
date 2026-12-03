// party-book-types.ts
//
// What the party book (PartyBook.ts) keeps, and what each change to it
// reports back for the party controller to tell: the notices to word in
// whose chat, the players whose `partyUpdated` must go out again, and the
// players whose party changed, for the worlds they play in.

import type { PartyNotice, PartyPlayer } from "@lorahworld/common/Parties";

export interface IPartyMember {
  uid: string;
  /** The character they last played as. */
  character_name: string;
  /** While every connection of theirs is closed: when the last one went. */
  away_since: number | null;
}

export interface IPartyInvite {
  /** The player invited. */
  uid: string;
  character_name: string;
  /** Who sent it. */
  from: PartyPlayer;
  /** When it lapses unanswered. */
  expires_at: number;
}

export interface IParty {
  party_id: string;
  /** Always one of the members. */
  leader_uid: string;
  /** In the order they joined, the founder first. */
  members: IPartyMember[];
  /** In the order they were sent. */
  invites: IPartyInvite[];
  /**
   * Whether anyone ever joined the founder: a party formed for an
   * invitation nobody took breaks up without a word.
   */
  formed: boolean;
}

/** A notice and the players to tell it to. */
export interface IPartyNoticeDelivery {
  to: readonly string[];
  notice: PartyNotice;
}

/** What one change to the book did. */
export interface IPartyBookChanges {
  notices: IPartyNoticeDelivery[];
  /** Players whose `partyUpdated` must go out again. */
  touched: Set<string>;
  /** Players whose party changed (null: none now), for their worlds. */
  memberships: Map<string, string | null>;
}

export type TPartyBookResult =
  | { ok: true; changes: IPartyBookChanges }
  | { ok: false; reason: string };

export function emptyPartyBookChanges(): IPartyBookChanges {
  return { notices: [], touched: new Set(), memberships: new Map() };
}

export function asPartyPlayer(member: IPartyMember | IPartyInvite): PartyPlayer {
  return { uid: member.uid, character_name: member.character_name };
}

export function partyMemberUids(party: IParty): string[] {
  return party.members.map((member): string => member.uid);
}

/** Everyone a party's view concerns: its members and the players it invited. */
export function touchParty(changes: IPartyBookChanges, party: IParty): void {
  for (const member of party.members) {
    changes.touched.add(member.uid);
  }
  for (const invite of party.invites) {
    changes.touched.add(invite.uid);
  }
}
