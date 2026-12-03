import { describe, expect, test } from "bun:test";
import {
  MAX_PARTY_SIZE,
  PARTY_INVITE_TTL_MS,
  PARTY_OFFLINE_GRACE_MS,
  type PartyNotice,
  type PartyPlayer,
} from "@lorahworld/common/Parties";
import { PartyBook } from "./PartyBook";
import { PARTY_REFUSALS } from "./party-refusals";
import type { IPartyBookChanges, TPartyBookResult } from "./party-book-types";

const player = (n: number, name: string): PartyPlayer => ({
  uid: `${n}${n}${n}${n}${n}${n}${n}${n}-0000-4000-8000-000000000000`,
  character_name: name,
});
const LORAH = player(1, "Lorah");
const WREN = player(2, "Wren");
const BRAM = player(3, "Bram");
const ILSA = player(4, "Ilsa");
const MAREN = player(5, "Maren");
const TOBIN = player(6, "Tobin");

function book() {
  const clock = { now: 1_000 };
  let next = 0;
  const parties = new PartyBook({
    now: () => clock.now,
    newPartyId: () => `party-${++next}`,
  });
  return { parties, clock };
}

function ok(result: TPartyBookResult): IPartyBookChanges {
  if (!result.ok) {
    throw new Error(`refused: ${result.reason}`);
  }
  return result.changes;
}

/** Each notice's kind, keyed by who it was told to. */
function told(changes: IPartyBookChanges): Record<string, PartyNotice["kind"][]> {
  const byPlayer: Record<string, PartyNotice["kind"][]> = {};
  for (const { to, notice } of changes.notices) {
    for (const uid of to) {
      (byPlayer[uid] ??= []).push(notice.kind);
    }
  }
  return byPlayer;
}

/** Lorah's party with Wren in it. */
function lorahAndWren() {
  const setup = book();
  ok(setup.parties.invite(LORAH, WREN));
  const party_id = setup.parties.getPartyOf(LORAH.uid)!.party_id;
  ok(setup.parties.answer(WREN, party_id, true));
  return { ...setup, party_id };
}

describe("inviting", () => {
  test("forms a party around the inviter, who leads it, and tells both", () => {
    const { parties } = book();
    const changes = ok(parties.invite(LORAH, WREN));
    const party = parties.getPartyOf(LORAH.uid)!;
    expect(party).toMatchObject({ party_id: "party-1", leader_uid: LORAH.uid, formed: false });
    expect(party.invites.map((invite) => invite.uid)).toEqual([WREN.uid]);
    expect(told(changes)).toEqual({ [WREN.uid]: ["invite_received"], [LORAH.uid]: ["invited"] });
    expect(changes.memberships).toEqual(new Map([[LORAH.uid, "party-1"]]));
    expect([...changes.touched].sort()).toEqual([LORAH.uid, WREN.uid].sort());
    expect(parties.listInvitesTo(WREN.uid).map(({ party: p }) => p.party_id)).toEqual(["party-1"]);
  });

  test("refuses oneself, a player already in a party, and a full party", () => {
    const { parties } = lorahAndWren();
    expect(parties.invite(LORAH, LORAH)).toEqual({ ok: false, reason: PARTY_REFUSALS.self_invite });
    expect(parties.invite(BRAM, WREN)).toEqual({
      ok: false,
      reason: PARTY_REFUSALS.already_in_party("Wren"),
    });
    // Two members and three invitations out fill a party of five
    for (const invited of [BRAM, ILSA, MAREN]) {
      ok(parties.invite(WREN, invited));
    }
    expect(MAX_PARTY_SIZE).toBe(5);
    expect(parties.invite(LORAH, TOBIN)).toEqual({ ok: false, reason: PARTY_REFUSALS.party_full });
  });

  test("asking again renews the invitation without a second one", () => {
    const { parties, clock } = book();
    ok(parties.invite(LORAH, WREN));
    clock.now += 30_000;
    const changes = ok(parties.invite(LORAH, WREN));
    const party = parties.getPartyOf(LORAH.uid)!;
    expect(party.invites).toHaveLength(1);
    expect(party.invites[0]!.expires_at).toBe(clock.now + PARTY_INVITE_TTL_MS);
    expect(told(changes)).toEqual({ [WREN.uid]: ["invite_received"] });
  });
});

describe("answering", () => {
  test("accepting joins the party and withdraws the other invitations", () => {
    const { parties } = book();
    ok(parties.invite(LORAH, WREN));
    ok(parties.invite(BRAM, WREN));
    const changes = ok(parties.answer(WREN, "party-1", true));
    const party = parties.getPartyOf(WREN.uid)!;
    expect(party.party_id).toBe("party-1");
    expect(party.members.map((member) => member.uid)).toEqual([LORAH.uid, WREN.uid]);
    expect(party.formed).toBeTrue();
    expect(told(changes)[WREN.uid]).toEqual(["joined"]);
    expect(told(changes)[LORAH.uid]).toEqual(["joined"]);
    // Bram's party, formed for Wren alone, broke up without a word
    expect(parties.getPartyOf(BRAM.uid)).toBeUndefined();
    expect(told(changes)[BRAM.uid]).toBeUndefined();
    expect(changes.memberships).toEqual(
      new Map([
        [WREN.uid, "party-1"],
        [BRAM.uid, null],
      ]),
    );
    expect(parties.listInvitesTo(WREN.uid)).toEqual([]);
  });

  test("declining tells the party, and a party never formed breaks up quietly", () => {
    const { parties } = book();
    ok(parties.invite(LORAH, WREN));
    const changes = ok(parties.answer(WREN, "party-1", false));
    expect(told(changes)).toEqual({ [LORAH.uid]: ["invite_declined"] });
    expect(parties.getPartyOf(LORAH.uid)).toBeUndefined();
    expect(changes.memberships.get(LORAH.uid)).toBeNull();
    expect(changes.touched.has(WREN.uid)).toBeTrue();
  });

  test("refuses a lapsed invitation, and joining while in another party", () => {
    const { parties, party_id } = lorahAndWren();
    expect(parties.answer(BRAM, party_id, true)).toEqual({ ok: false, reason: PARTY_REFUSALS.no_invite });
    // Ilsa, invited, forms a party of her own before answering
    ok(parties.invite(WREN, ILSA));
    ok(parties.invite(ILSA, MAREN));
    expect(parties.answer(ILSA, party_id, true)).toEqual({
      ok: false,
      reason: PARTY_REFUSALS.in_another_party,
    });
    // Declining is always allowed
    ok(parties.answer(ILSA, party_id, false));
    expect(parties.getPartyOf(ILSA.uid)?.leader_uid).toBe(ILSA.uid);
    expect(parties.getPartyOf(LORAH.uid)?.invites).toEqual([]);
  });
});

describe("leaving and the lead", () => {
  test("the lead passes on when the leader leaves", () => {
    const { parties } = lorahAndWren();
    ok(parties.invite(LORAH, BRAM));
    ok(parties.answer(BRAM, parties.getPartyOf(LORAH.uid)!.party_id, true));
    const changes = ok(parties.leave(LORAH.uid));
    const party = parties.getPartyOf(WREN.uid)!;
    expect(party.leader_uid).toBe(WREN.uid);
    expect(told(changes)[LORAH.uid]).toEqual(["left"]);
    expect(told(changes)[WREN.uid]).toEqual(["left", "leader"]);
    expect(changes.memberships).toEqual(new Map([[LORAH.uid, null]]));
  });

  test("a party left with one member breaks up, and they hear it", () => {
    const { parties } = lorahAndWren();
    const changes = ok(parties.leave(WREN.uid));
    expect(parties.getPartyOf(LORAH.uid)).toBeUndefined();
    expect(told(changes)[LORAH.uid]).toEqual(["left", "disbanded"]);
    expect(changes.memberships).toEqual(
      new Map([
        [WREN.uid, null],
        [LORAH.uid, null],
      ]),
    );
    expect(parties.leave(WREN.uid)).toEqual({ ok: false, reason: PARTY_REFUSALS.not_in_party });
  });

  test("a lone member waiting on an invitation keeps the party", () => {
    const { parties } = lorahAndWren();
    ok(parties.invite(LORAH, BRAM));
    ok(parties.leave(WREN.uid));
    expect(parties.getPartyOf(LORAH.uid)?.invites.map((invite) => invite.uid)).toEqual([BRAM.uid]);
  });

  test("the leader alone removes members and hands on the lead", () => {
    const { parties } = lorahAndWren();
    ok(parties.invite(WREN, BRAM));
    ok(parties.answer(BRAM, parties.getPartyOf(WREN.uid)!.party_id, true));
    expect(parties.remove(WREN.uid, BRAM.uid)).toEqual({ ok: false, reason: PARTY_REFUSALS.not_leader });
    expect(parties.remove(LORAH.uid, LORAH.uid)).toEqual({ ok: false, reason: PARTY_REFUSALS.remove_self });
    expect(parties.remove(LORAH.uid, ILSA.uid)).toEqual({ ok: false, reason: PARTY_REFUSALS.not_a_member });

    const removed = ok(parties.remove(LORAH.uid, BRAM.uid));
    expect(told(removed)[BRAM.uid]).toEqual(["removed"]);
    expect(removed.notices[0]!.notice).toEqual({ kind: "removed", who: BRAM, by: LORAH });
    expect(parties.getPartyOf(BRAM.uid)).toBeUndefined();

    expect(parties.promote(LORAH.uid, LORAH.uid)).toEqual({
      ok: false,
      reason: PARTY_REFUSALS.already_leader,
    });
    const promoted = ok(parties.promote(LORAH.uid, WREN.uid));
    expect(told(promoted)).toEqual({ [LORAH.uid]: ["leader"], [WREN.uid]: ["leader"] });
    expect(parties.getPartyOf(LORAH.uid)!.leader_uid).toBe(WREN.uid);
  });
});

describe("time and presence", () => {
  test("an away member keeps their place through the grace, and is let go after it", () => {
    const { parties, clock } = lorahAndWren();
    ok(parties.invite(LORAH, BRAM));
    ok(parties.answer(BRAM, parties.getPartyOf(LORAH.uid)!.party_id, true));
    const away = parties.markAway(LORAH.uid)!;
    expect(told(away)).toEqual({ [WREN.uid]: ["away"], [BRAM.uid]: ["away"] });
    expect(parties.markAway(LORAH.uid)).toBeNull();
    expect(parties.nextDeadline()).toBe(clock.now + PARTY_OFFLINE_GRACE_MS);

    // Back within the grace: as if never gone
    clock.now += PARTY_OFFLINE_GRACE_MS - 1;
    expect(told(parties.markBack(LORAH.uid)!)).toEqual({ [WREN.uid]: ["back"], [BRAM.uid]: ["back"] });
    expect(parties.nextDeadline()).toBeNull();

    // Gone past it: dropped, and the lead passes to Wren
    parties.markAway(LORAH.uid);
    clock.now += PARTY_OFFLINE_GRACE_MS;
    const expired = parties.expire();
    expect(told(expired)[WREN.uid]).toEqual(["dropped", "leader"]);
    expect(parties.getPartyOf(LORAH.uid)).toBeUndefined();
    expect(parties.getPartyOf(WREN.uid)!.leader_uid).toBe(WREN.uid);
    expect(expired.memberships.get(LORAH.uid)).toBeNull();
  });

  test("the lead passes over an away member", () => {
    const { parties } = lorahAndWren();
    ok(parties.invite(LORAH, BRAM));
    ok(parties.answer(BRAM, parties.getPartyOf(LORAH.uid)!.party_id, true));
    parties.markAway(WREN.uid);
    ok(parties.leave(LORAH.uid));
    expect(parties.getPartyOf(BRAM.uid)!.leader_uid).toBe(BRAM.uid);
  });

  test("an unanswered invitation lapses, and the party formed for it breaks up", () => {
    const { parties, clock } = book();
    ok(parties.invite(LORAH, WREN));
    expect(parties.nextDeadline()).toBe(clock.now + PARTY_INVITE_TTL_MS);
    clock.now += PARTY_INVITE_TTL_MS - 1;
    expect(parties.expire().notices).toEqual([]);
    clock.now += 1;
    const expired = parties.expire();
    expect(told(expired)).toEqual({ [LORAH.uid]: ["invite_lapsed"] });
    expect(expired.touched.has(WREN.uid)).toBeTrue();
    expect(parties.getPartyOf(LORAH.uid)).toBeUndefined();
    expect(parties.listInvitesTo(WREN.uid)).toEqual([]);
  });

  test("a player playing another character is known by its name", () => {
    const { parties } = lorahAndWren();
    ok(parties.invite(LORAH, BRAM));
    expect(parties.rename(LORAH.uid, "Lorah")).toBeNull();
    const renamed = parties.rename(LORAH.uid, "Lorelei")!;
    expect(renamed.touched.has(WREN.uid)).toBeTrue();
    const party = parties.getPartyOf(WREN.uid)!;
    expect(party.members[0]!.character_name).toBe("Lorelei");
    expect(party.invites[0]!.from.character_name).toBe("Lorelei");
    expect(parties.rename(BRAM.uid, "Bramble")).not.toBeNull();
    expect(party.invites[0]!.character_name).toBe("Bramble");
  });
});
