import { describe, expect, test } from "bun:test";
import type { PartyInviteView, PartyView } from "@lorahworld/common/Parties";
import {
  choosePartyInvite,
  findPartyMemberByName,
  joinNames,
  listOtherPartyMemberUids,
  partyStandingOf,
} from "./party-lookup";
import { describePartyMemberWhereabouts, describePartyRoster } from "./party-roster";

const ME = "11111111-1111-4111-8111-111111111111";
const WREN = "22222222-2222-4222-8222-222222222222";
const BRAM = "33333333-3333-4333-8333-333333333333";
const ILSA = "44444444-4444-4444-8444-444444444444";

const PARTY: PartyView = {
  party_id: "8a1d4f3e-2b6c-4d7e-9f80-1a2b3c4d5e6f",
  leader_uid: WREN,
  members: [
    { uid: WREN, character_name: "Sir Wren", world: "lorahworld", online: true },
    { uid: ME, character_name: "Lorah", world: "lorahworld", online: true },
    { uid: BRAM, character_name: "Bram", online: true },
  ],
  invited: [{ uid: ILSA, character_name: "Ilsa" }],
};

const invite = (party_id: string, character_name: string): PartyInviteView => ({
  party_id,
  from: { uid: crypto.randomUUID(), character_name },
  member_count: 1,
});

describe("the party's lookups", () => {
  test("the other members, by uid", () => {
    expect([...listOtherPartyMemberUids(PARTY, ME)]).toEqual([WREN, BRAM]);
    expect(listOtherPartyMemberUids(null, ME).size).toBe(0);
  });

  test("where a player stands with the party", () => {
    expect(partyStandingOf(PARTY, BRAM)).toBe("member");
    expect(partyStandingOf(PARTY, ILSA)).toBe("invited");
    expect(partyStandingOf(PARTY, crypto.randomUUID())).toBeNull();
    expect(partyStandingOf(null, BRAM)).toBeNull();
  });

  test("a member by name, in any case and with its spaces", () => {
    expect(findPartyMemberByName(PARTY, " sir WREN ")?.uid).toBe(WREN);
    expect(findPartyMemberByName(PARTY, "Ilsa")).toBeUndefined();
  });

  test("which invitation an answer means", () => {
    const a = invite("9b2e5a4f-3c7d-4e8a-8f91-2b3c4d5e6f70", "Sir Wren");
    const b = invite("0c3f6b5a-4d8e-4f9b-9a02-3c4d5e6f7081", "Bram");
    expect(choosePartyInvite([], "")).toEqual({ ok: false, reason: "none" });
    expect(choosePartyInvite([a], "")).toEqual({ ok: true, invite: a });
    expect(choosePartyInvite([a, b], "")).toEqual({ ok: false, reason: "ambiguous" });
    expect(choosePartyInvite([a, b], "sir wren")).toEqual({ ok: true, invite: a });
    expect(choosePartyInvite([a, b], "Ilsa")).toEqual({ ok: false, reason: "unknown" });
  });

  test("names run together", () => {
    expect(joinNames([])).toBe("");
    expect(joinNames(["Lorah"])).toBe("Lorah");
    expect(joinNames(["Lorah", "Wren"])).toBe("Lorah and Wren");
    expect(joinNames(["Lorah", "Wren", "Bram"])).toBe("Lorah, Wren and Bram");
  });
});

describe("the party's roster", () => {
  test("where a member is from the local player's world", () => {
    const [wren, , bram] = PARTY.members;
    expect(describePartyMemberWhereabouts(wren!, "lorahworld")).toBe("here");
    expect(describePartyMemberWhereabouts(wren!, "tutorial")).toBe("in lorahworld");
    // A spectator, or a player in the lobby: unsaid
    expect(describePartyMemberWhereabouts(bram!, "lorahworld")).toBeNull();
    expect(describePartyMemberWhereabouts({ ...bram!, online: false }, "lorahworld")).toBe("away");
  });

  test("a member of the party reads who leads it", () => {
    expect(describePartyRoster(PARTY, [], ME, "lorahworld")[0]).toBe(
      "Your party (3/5): Sir Wren (leader, here), you and Bram.",
    );
  });
});
