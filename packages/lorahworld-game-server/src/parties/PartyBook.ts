// PartyBook.ts
//
// Every party on the server, kept on its main thread (parties span worlds,
// like whispers): who is in which, who leads each, the invitations out and
// the members away. Pure bookkeeping — no sockets, no timers, the clock
// and party ids handed in — so every rule is unit-tested here; the party
// controller (PartyController.ts) tells the players and their worlds what
// each change did, from the changes it reports.
//
// The rules: a player in no party who invites someone forms one around
// themselves and leads it; any member may invite, up to MAX_PARTY_SIZE
// with the invitations out counted; a player already in a party cannot be
// invited, nor accept another party's invitation; joining withdraws every
// other invitation out to them. The leader alone removes members and hands
// on the lead, which passes to the longest-standing member still here when
// the leader goes. A party left with one member and no invitation out
// breaks up.

import {
  MAX_PARTY_SIZE,
  PARTY_INVITE_TTL_MS,
  type PartyPlayer,
} from "@lorahworld/common/Parties";
import { PARTY_REFUSALS } from "./party-refusals";
import {
  asPartyPlayer,
  emptyPartyBookChanges,
  partyMemberUids,
  touchParty,
  type IParty,
  type IPartyBookChanges,
  type IPartyMember,
  type TPartyBookResult,
} from "./party-book-types";
import {
  createPartyBookState,
  findPartyOf,
  listInvitesTo,
  removePartyMember,
  settleParty,
  withdrawInvitesTo,
  type IPartyBookState,
} from "./party-book-state";
import {
  expirePartyDeadlines,
  markPartyMemberAway,
  markPartyMemberBack,
  nextPartyDeadline,
  renamePartyPlayer,
} from "./party-book-presence";

export interface IPartyBookOpts {
  now: () => number;
  newPartyId: () => string;
}

const refuse = (reason: string): TPartyBookResult => ({ ok: false, reason });
const done = (changes: IPartyBookChanges): TPartyBookResult => ({ ok: true, changes });

export class PartyBook {
  private readonly opts: IPartyBookOpts;
  private readonly state: IPartyBookState = createPartyBookState();

  public constructor(opts: IPartyBookOpts) {
    this.opts = opts;
  }

  /** The party a player is a member of. */
  public getPartyOf(uid: string): IParty | undefined {
    return findPartyOf(this.state, uid);
  }

  /** Every invitation out to a player, with its party. */
  public listInvitesTo(uid: string): ReturnType<typeof listInvitesTo> {
    return listInvitesTo(this.state, uid);
  }

  /** Every party there is. */
  public listParties(): IParty[] {
    return [...this.state.parties.values()];
  }

  /** `from` invites `to` into their party, forming one if they have none. */
  public invite(from: PartyPlayer, to: PartyPlayer): TPartyBookResult {
    if (from.uid === to.uid) {
      return refuse(PARTY_REFUSALS.self_invite);
    }
    if (this.state.partyOf.has(to.uid)) {
      return refuse(PARTY_REFUSALS.already_in_party(to.character_name));
    }
    const changes: IPartyBookChanges = emptyPartyBookChanges();
    const party: IParty = this.getPartyOf(from.uid) ?? this.formParty(from, changes);
    const expires_at: number = this.opts.now() + PARTY_INVITE_TTL_MS;
    const renewed = party.invites.find((invite) => invite.uid === to.uid);
    if (renewed) {
      renewed.expires_at = expires_at;
      renewed.from = from;
    } else if (party.members.length + party.invites.length >= MAX_PARTY_SIZE) {
      return refuse(PARTY_REFUSALS.party_full);
    } else {
      party.invites.push({ uid: to.uid, character_name: to.character_name, from, expires_at });
      changes.notices.push({
        to: partyMemberUids(party),
        notice: { kind: "invited", who: to, by: from },
      });
    }
    changes.notices.push({ to: [to.uid], notice: { kind: "invite_received", from } });
    touchParty(changes, party);
    return done(changes);
  }

  /** `as` answers the invitation of the party `party_id`. */
  public answer(as: PartyPlayer, party_id: string, accept: boolean): TPartyBookResult {
    const party: IParty | undefined = this.state.parties.get(party_id);
    const invited: boolean = !!party?.invites.some((invite) => invite.uid === as.uid);
    if (!party || !invited) {
      return refuse(PARTY_REFUSALS.no_invite);
    }
    if (accept && this.state.partyOf.has(as.uid)) {
      return refuse(PARTY_REFUSALS.in_another_party);
    }
    const changes: IPartyBookChanges = emptyPartyBookChanges();
    touchParty(changes, party);
    party.invites = party.invites.filter((invite) => invite.uid !== as.uid);
    if (!accept) {
      changes.notices.push({
        to: partyMemberUids(party),
        notice: { kind: "invite_declined", who: as },
      });
      settleParty(this.state, party, changes);
      return done(changes);
    }
    party.members.push({ uid: as.uid, character_name: as.character_name, away_since: null });
    party.formed = true;
    this.state.partyOf.set(as.uid, party.party_id);
    changes.memberships.set(as.uid, party.party_id);
    changes.notices.push({ to: partyMemberUids(party), notice: { kind: "joined", who: as } });
    withdrawInvitesTo(this.state, as.uid, changes);
    return done(changes);
  }

  /** A member leaves their party. */
  public leave(uid: string): TPartyBookResult {
    const party: IParty | undefined = this.getPartyOf(uid);
    const member: IPartyMember | undefined = party?.members.find((entry) => entry.uid === uid);
    if (!party || !member) {
      return refuse(PARTY_REFUSALS.not_in_party);
    }
    const changes: IPartyBookChanges = emptyPartyBookChanges();
    changes.notices.push({
      to: partyMemberUids(party),
      notice: { kind: "left", who: asPartyPlayer(member) },
    });
    removePartyMember(this.state, party, uid, changes);
    return done(changes);
  }

  /** The leader `by_uid` removes the member `uid`. */
  public remove(by_uid: string, uid: string): TPartyBookResult {
    const checked = this.leaderCommand(by_uid, uid, PARTY_REFUSALS.remove_self);
    if ("reason" in checked) {
      return refuse(checked.reason);
    }
    const { party, leader, member } = checked;
    const changes: IPartyBookChanges = emptyPartyBookChanges();
    changes.notices.push({
      to: partyMemberUids(party),
      notice: { kind: "removed", who: asPartyPlayer(member), by: asPartyPlayer(leader) },
    });
    removePartyMember(this.state, party, uid, changes);
    return done(changes);
  }

  /** The leader `by_uid` hands the lead to the member `uid`. */
  public promote(by_uid: string, uid: string): TPartyBookResult {
    const checked = this.leaderCommand(by_uid, uid, PARTY_REFUSALS.already_leader);
    if ("reason" in checked) {
      return refuse(checked.reason);
    }
    const { party, member } = checked;
    party.leader_uid = uid;
    const changes: IPartyBookChanges = emptyPartyBookChanges();
    changes.notices.push({
      to: partyMemberUids(party),
      notice: { kind: "leader", who: asPartyPlayer(member) },
    });
    touchParty(changes, party);
    return done(changes);
  }

  public markAway(uid: string): IPartyBookChanges | null {
    return markPartyMemberAway(this.state, uid, this.opts.now());
  }

  public markBack(uid: string): IPartyBookChanges | null {
    return markPartyMemberBack(this.state, uid);
  }

  public rename(uid: string, character_name: string): IPartyBookChanges | null {
    return renamePartyPlayer(this.state, uid, character_name);
  }

  /** Lapse what is due; see party-book-presence.ts. */
  public expire(): IPartyBookChanges {
    return expirePartyDeadlines(this.state, this.opts.now());
  }

  public nextDeadline(): number | null {
    return nextPartyDeadline(this.state);
  }

  private formParty(founder: PartyPlayer, changes: IPartyBookChanges): IParty {
    const party: IParty = {
      party_id: this.opts.newPartyId(),
      leader_uid: founder.uid,
      members: [{ uid: founder.uid, character_name: founder.character_name, away_since: null }],
      invites: [],
      formed: false,
    };
    this.state.parties.set(party.party_id, party);
    this.state.partyOf.set(founder.uid, party.party_id);
    changes.memberships.set(founder.uid, party.party_id);
    return party;
  }

  /** A leader's command on another member: refused unless it is one. */
  private leaderCommand(
    by_uid: string,
    uid: string,
    on_self: string,
  ): { party: IParty; leader: IPartyMember; member: IPartyMember } | { reason: string } {
    const party: IParty | undefined = this.getPartyOf(by_uid);
    const leader: IPartyMember | undefined = party?.members.find((entry) => entry.uid === by_uid);
    if (!party || !leader) {
      return { reason: PARTY_REFUSALS.not_in_party };
    }
    if (party.leader_uid !== by_uid) {
      return { reason: PARTY_REFUSALS.not_leader };
    }
    if (uid === by_uid) {
      return { reason: on_self };
    }
    const member: IPartyMember | undefined = party.members.find((entry) => entry.uid === uid);
    if (!member) {
      return { reason: PARTY_REFUSALS.not_a_member };
    }
    return { party, leader, member };
  }
}

export default PartyBook;
