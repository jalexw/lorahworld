// party-book-presence.ts
//
// The party book's side of time passing and players coming and going: a
// member whose every connection closed is kept, away, for
// PARTY_OFFLINE_GRACE_MS before the party lets them go; an invitation
// lapses after PARTY_INVITE_TTL_MS; a member who comes back under another
// character is known by its name from then on.

import {
  PARTY_OFFLINE_GRACE_MS,
} from "@lorahworld/common/Parties";
import {
  asPartyPlayer,
  emptyPartyBookChanges,
  partyMemberUids,
  touchParty,
  type IParty,
  type IPartyBookChanges,
  type IPartyMember,
} from "./party-book-types";
import {
  findPartyOf,
  removePartyMember,
  settleParty,
  type IPartyBookState,
} from "./party-book-state";

function memberOf(party: IParty | undefined, uid: string): IPartyMember | undefined {
  return party?.members.find((member) => member.uid === uid);
}

/** Every connection of a member closed: the rest of the party hears so. Null: nothing changed. */
export function markPartyMemberAway(
  state: IPartyBookState,
  uid: string,
  now: number,
): IPartyBookChanges | null {
  const party: IParty | undefined = findPartyOf(state, uid);
  const member: IPartyMember | undefined = memberOf(party, uid);
  if (!party || !member || member.away_since !== null) {
    return null;
  }
  member.away_since = now;
  const changes: IPartyBookChanges = emptyPartyBookChanges();
  changes.notices.push({
    to: partyMemberUids(party).filter((other) => other !== uid),
    notice: { kind: "away", who: asPartyPlayer(member) },
  });
  touchParty(changes, party);
  return changes;
}

/** An away member connected again, within their grace. Null: nothing changed. */
export function markPartyMemberBack(
  state: IPartyBookState,
  uid: string,
): IPartyBookChanges | null {
  const party: IParty | undefined = findPartyOf(state, uid);
  const member: IPartyMember | undefined = memberOf(party, uid);
  if (!party || !member || member.away_since === null) {
    return null;
  }
  member.away_since = null;
  const changes: IPartyBookChanges = emptyPartyBookChanges();
  changes.notices.push({
    to: partyMemberUids(party).filter((other) => other !== uid),
    notice: { kind: "back", who: asPartyPlayer(member) },
  });
  touchParty(changes, party);
  return changes;
}

/**
 * A player is playing a character by another name now: the parties that
 * know them — as a member, as invited, or as the sender of an invitation —
 * call them by it. Null: nothing changed.
 */
export function renamePartyPlayer(
  state: IPartyBookState,
  uid: string,
  character_name: string,
): IPartyBookChanges | null {
  let changes: IPartyBookChanges | null = null;
  for (const party of state.parties.values()) {
    let renamed = false;
    for (const named of [...party.members, ...party.invites]) {
      if (named.uid === uid && named.character_name !== character_name) {
        named.character_name = character_name;
        renamed = true;
      }
    }
    for (const invite of party.invites) {
      if (invite.from.uid === uid && invite.from.character_name !== character_name) {
        invite.from = { uid, character_name };
        renamed = true;
      }
    }
    if (renamed) {
      changes ??= emptyPartyBookChanges();
      touchParty(changes, party);
    }
  }
  return changes;
}

/**
 * Lapse the invitations whose time is up and let go of the members away
 * longer than their grace.
 */
export function expirePartyDeadlines(state: IPartyBookState, now: number): IPartyBookChanges {
  const changes: IPartyBookChanges = emptyPartyBookChanges();
  for (const party of [...state.parties.values()]) {
    const lapsed = party.invites.filter((invite) => invite.expires_at <= now);
    if (lapsed.length > 0) {
      touchParty(changes, party);
      party.invites = party.invites.filter((invite) => invite.expires_at > now);
      for (const invite of lapsed) {
        changes.notices.push({
          to: partyMemberUids(party),
          notice: { kind: "invite_lapsed", who: asPartyPlayer(invite) },
        });
      }
    }
    const gone = party.members.filter(
      (member) => member.away_since !== null && now - member.away_since >= PARTY_OFFLINE_GRACE_MS,
    );
    for (const member of gone) {
      changes.notices.push({
        to: partyMemberUids(party).filter((other) => other !== member.uid),
        notice: { kind: "dropped", who: asPartyPlayer(member) },
      });
      removePartyMember(state, party, member.uid, changes);
    }
    if (state.parties.has(party.party_id)) {
      settleParty(state, party, changes);
    }
  }
  return changes;
}

/** When the next invitation lapses or away member is let go; null: nothing pending. */
export function nextPartyDeadline(state: IPartyBookState): number | null {
  let next: number | null = null;
  const consider = (at: number): void => {
    next = next === null ? at : Math.min(next, at);
  };
  for (const party of state.parties.values()) {
    for (const invite of party.invites) {
      consider(invite.expires_at);
    }
    for (const member of party.members) {
      if (member.away_since !== null) {
        consider(member.away_since + PARTY_OFFLINE_GRACE_MS);
      }
    }
  }
  return next;
}
