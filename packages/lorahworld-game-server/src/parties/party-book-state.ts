// party-book-state.ts
//
// The party book's state — every party by id, and which party each member
// is in — and the steps every change shares: a member going (the lead
// passing on), a party settling once it is too small to go on (breaking
// up), and the invitations to a player withdrawn once they joined a party.
// Each records what it did in the changes it is handed.

import {
  asPartyPlayer,
  partyMemberUids,
  touchParty,
  type IParty,
  type IPartyBookChanges,
  type IPartyInvite,
  type IPartyMember,
} from "./party-book-types";

export interface IPartyBookState {
  readonly parties: Map<string, IParty>;
  /** Member uid → the id of the party they are in. */
  readonly partyOf: Map<string, string>;
}

export function createPartyBookState(): IPartyBookState {
  return { parties: new Map(), partyOf: new Map() };
}

/** The party a player is a member of. */
export function findPartyOf(state: IPartyBookState, uid: string): IParty | undefined {
  const party_id: string | undefined = state.partyOf.get(uid);
  return party_id === undefined ? undefined : state.parties.get(party_id);
}

/** Every invitation out to a player, with its party, oldest party first. */
export function listInvitesTo(
  state: IPartyBookState,
  uid: string,
): { party: IParty; invite: IPartyInvite }[] {
  const found: { party: IParty; invite: IPartyInvite }[] = [];
  for (const party of state.parties.values()) {
    const invite: IPartyInvite | undefined = party.invites.find((entry) => entry.uid === uid);
    if (invite) {
      found.push({ party, invite });
    }
  }
  return found;
}

/**
 * Break a party up once it cannot go on: nobody left in it, or one member
 * with no invitation out. The last member hears it broke up, unless it
 * never formed (an invitation nobody took).
 */
export function settleParty(
  state: IPartyBookState,
  party: IParty,
  changes: IPartyBookChanges,
): void {
  if (party.members.length > 1 || (party.members.length === 1 && party.invites.length > 0)) {
    return;
  }
  touchParty(changes, party);
  for (const member of party.members) {
    state.partyOf.delete(member.uid);
    changes.memberships.set(member.uid, null);
    if (party.formed) {
      changes.notices.push({ to: [member.uid], notice: { kind: "disbanded" } });
    }
  }
  party.members = [];
  party.invites = [];
  state.parties.delete(party.party_id);
}

/** Who leads once the leader is gone: the first member still here, else the first. */
function nextLeader(party: IParty): IPartyMember | undefined {
  return party.members.find((member) => member.away_since === null) ?? party.members[0];
}

/**
 * Take a member out of their party: the lead passes on if it was theirs,
 * and the party settles. Their notice ("left", "removed", …) is the
 * caller's to word, before this.
 */
export function removePartyMember(
  state: IPartyBookState,
  party: IParty,
  uid: string,
  changes: IPartyBookChanges,
): void {
  const index: number = party.members.findIndex((member) => member.uid === uid);
  if (index < 0) {
    return;
  }
  touchParty(changes, party);
  party.members.splice(index, 1);
  state.partyOf.delete(uid);
  changes.memberships.set(uid, null);
  if (party.leader_uid === uid) {
    const leader: IPartyMember | undefined = nextLeader(party);
    if (leader) {
      party.leader_uid = leader.uid;
      // Only worth a word if the party goes on
      if (party.members.length > 1 || party.invites.length > 0) {
        changes.notices.push({
          to: partyMemberUids(party),
          notice: { kind: "leader", who: asPartyPlayer(leader) },
        });
      }
    }
  }
  settleParty(state, party, changes);
}

/** Withdraw every invitation out to a player (they joined a party). */
export function withdrawInvitesTo(
  state: IPartyBookState,
  uid: string,
  changes: IPartyBookChanges,
): void {
  for (const { party } of listInvitesTo(state, uid)) {
    touchParty(changes, party);
    party.invites = party.invites.filter((invite) => invite.uid !== uid);
    settleParty(state, party, changes);
  }
}
