import { describe, expect, test } from "bun:test";
import { mapPartyMembers, partyMemberPositionsKey } from "./draw-map-party-members";

const WREN = "22222222-2222-4222-8222-222222222222";
const BRAM = "33333333-3333-4333-8333-333333333333";
const STRANGER = "44444444-4444-4444-8444-444444444444";

const positions = {
  [WREN]: { position: [10.1, 4, -3.9] as const },
  [STRANGER]: { position: [0, 0, 0] as const },
};

describe("mapPartyMembers", () => {
  test("marks the members standing in this world, and only them", () => {
    // Bram plays elsewhere: no position here
    expect(mapPartyMembers(positions, new Set([WREN, BRAM]))).toEqual([{ x: 10.1, z: -3.9 }]);
    expect(mapPartyMembers(positions, new Set())).toEqual([]);
  });
});

describe("partyMemberPositionsKey", () => {
  test("changes when a member moves half a block, not for a stranger or a shuffle", () => {
    const members = new Set([WREN]);
    const key: string = partyMemberPositionsKey(positions, members);
    expect(partyMemberPositionsKey({ ...positions, [STRANGER]: { position: [9, 9, 9] } }, members)).toBe(key);
    expect(partyMemberPositionsKey({ ...positions, [WREN]: { position: [10.2, 4, -3.95] } }, members)).toBe(key);
    expect(partyMemberPositionsKey({ ...positions, [WREN]: { position: [10.9, 4, -3.9] } }, members)).not.toBe(key);
  });
});
