import { describe, expect, test } from "bun:test";
import { BroadcastInterest } from "./BroadcastInterest";
import type { TInterestState } from "./compute-interest";
import { audienceFor } from "./audience";

const CHUNK = 10;
const ALICE = "00000000-0000-4000-8000-00000000000a";
const BOB = "00000000-0000-4000-8000-00000000000b";
const SLIME = "00000000-0000-4000-8000-0000000000f1";

function world(players: Record<string, number>, slimeChunk?: number): TInterestState {
  const at = (chunks: number): [number, number, number] => [chunks * CHUNK + 1, 0, 1];
  return {
    users: Object.keys(players),
    player_positions: Object.fromEntries(
      Object.entries(players).map(([uid, chunks]) => [uid, { uid, position: at(chunks), velocity: [0, 0, 0] }]),
    ),
    player_spawn_locations: {},
    mobs:
      slimeChunk === undefined
        ? {}
        : {
            [SLIME]: {
              mob_id: SLIME,
              mob_type_id: "slime",
              position: at(slimeChunk),
              velocity: [0, 0, 0],
              health: 4,
              facing_yaw: 0,
              wander_yaw: 0,
              next_wander_tick: 0,
            },
          },
  };
}

describe("BroadcastInterest", () => {
  test("remembers last tick's views: what stays in range is not new again", () => {
    const interest = new BroadcastInterest();
    const opts = { chunk_size: CHUNK, base_range: 5, reportedRange: () => undefined };
    const first = interest.advance({ ...opts, state: world({ [ALICE]: 0, [BOB]: 2 }) });
    expect(first.playerNewAudiences.get(BOB)?.length).toBe(2);
    const second = interest.advance({ ...opts, state: world({ [ALICE]: 0, [BOB]: 3 }) });
    expect(second.playerNewAudiences.size).toBe(0);
  });

  test("a player's range is the push radius, or how far their client asked for terrain — and never shrinks", () => {
    const interest = new BroadcastInterest();
    let reported: number | undefined = undefined;
    const advance = () =>
      interest.advance({
        state: world({ [ALICE]: 0 }, 9),
        chunk_size: CHUNK,
        base_range: 5,
        reportedRange: () => reported,
      });
    expect(advance().mobAudiences.has(SLIME)).toBe(false);
    reported = 12;
    expect(advance().mobAudiences.get(SLIME)).toEqual([ALICE]);
    // A smaller query later (a client lowering its render distance asks for
    // nothing; a lone chunk re-asked for reaches less) narrows nothing
    reported = 2;
    expect(advance().mobAudiences.get(SLIME)).toEqual([ALICE]);
  });

  test("a range is forgotten with the player: back in the world, they start from the push radius", () => {
    const interest = new BroadcastInterest();
    const advance = (state: TInterestState, reported?: number) =>
      interest.advance({ state, chunk_size: CHUNK, base_range: 5, reportedRange: () => reported });
    advance(world({ [ALICE]: 0 }, 9), 12);
    advance(world({}, 9));
    expect(advance(world({ [ALICE]: 0 }, 9)).mobAudiences.has(SLIME)).toBe(false);
  });

  test("stateChanged: true for a first or different state, false for the same one again", () => {
    const interest = new BroadcastInterest();
    expect(interest.stateChanged(ALICE, "a")).toBe(true);
    expect(interest.stateChanged(ALICE, "a")).toBe(false);
    expect(interest.stateChanged(ALICE, "b")).toBe(true);
    expect(interest.stateChanged(BOB, "b")).toBe(true);
  });

  test("a departed player's last state is forgotten, so a return sends it afresh", () => {
    const interest = new BroadcastInterest();
    const opts = { chunk_size: CHUNK, base_range: 5, reportedRange: () => undefined };
    interest.advance({ ...opts, state: world({ [ALICE]: 0 }) });
    interest.stateChanged(ALICE, "a");
    interest.advance({ ...opts, state: world({}) });
    interest.advance({ ...opts, state: world({ [ALICE]: 0 }) });
    expect(interest.stateChanged(ALICE, "a")).toBe(true);
  });
});

describe("audienceFor", () => {
  const users = [ALICE, BOB];
  test("nobody: null, so nothing is sent", () => {
    expect(audienceFor(undefined, users)).toBeNull();
    expect(audienceFor([], users)).toBeNull();
  });
  test("everybody in the world: the world's room", () => {
    expect(audienceFor([BOB, ALICE], users)).toBeUndefined();
  });
  test("one player: their uid; some: their uids", () => {
    expect(audienceFor([BOB], users)).toBe(BOB);
    expect(audienceFor([BOB], [ALICE, BOB, SLIME])).toBe(BOB);
    expect(audienceFor([ALICE, BOB], [ALICE, BOB, SLIME])).toEqual([ALICE, BOB]);
  });
});
