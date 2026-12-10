import { describe, expect, test } from "bun:test";
import type { ServerMobState } from "@lorahworld/common/Combat";
import {
  computeInterest,
  type IInterestUpdate,
  type IViewerInterest,
  type TInterestState,
} from "./compute-interest";
import { INTEREST_EXIT_MARGIN_CHUNKS, isWithinInterest } from "./interest-geometry";

const CHUNK = 10;
const RANGE = 5;
const ALICE = "00000000-0000-4000-8000-00000000000a";
const BOB = "00000000-0000-4000-8000-00000000000b";
const CARA = "00000000-0000-4000-8000-00000000000c";
const SLIME = "00000000-0000-4000-8000-0000000000f1";
const DEER = "00000000-0000-4000-8000-0000000000f2";

type TPosition = [number, number, number];

/** A position `chunks` chunks east of the origin chunk's middle. */
const east = (chunks: number): TPosition => [chunks * CHUNK + CHUNK / 2, 0, CHUNK / 2];

function mob(mob_id: string, position: TPosition): ServerMobState {
  return {
    mob_id,
    mob_type_id: "slime",
    position,
    velocity: [0, 0, 0],
    health: 4,
    facing_yaw: 0,
    wander_yaw: 0,
    next_wander_tick: 0,
  };
}

function world(opts: {
  players?: Record<string, TPosition>;
  spawning?: Record<string, TPosition>;
  parties?: Record<string, string>;
  mobs?: Record<string, TPosition>;
}): TInterestState {
  const players = opts.players ?? {};
  return {
    users: [...Object.keys(players), ...Object.keys(opts.spawning ?? {})],
    player_positions: Object.fromEntries(
      Object.entries(players).map(([uid, position]) => [uid, { uid, position, velocity: [0, 0, 0] }]),
    ),
    player_spawn_locations: { ...opts.spawning },
    player_parties: opts.parties,
    mobs: Object.fromEntries(Object.entries(opts.mobs ?? {}).map(([id, position]) => [id, mob(id, position)])),
  };
}

function interestIn(
  state: TInterestState,
  previous: ReadonlyMap<string, IViewerInterest> = new Map(),
  rangeOf: (uid: string) => number = () => RANGE,
): IInterestUpdate {
  return computeInterest({ state, previous, rangeOf, chunk_size: CHUNK });
}

const sorted = (list: readonly string[] | undefined): string[] => [...(list ?? [])].sort();

describe("isWithinInterest", () => {
  test("in range out to the ring of the range, and a ring further for what was in range", () => {
    expect(isWithinInterest([0, 0], [RANGE, -RANGE], RANGE, false)).toBe(true);
    expect(isWithinInterest([0, 0], [RANGE + 1, 0], RANGE, false)).toBe(false);
    expect(isWithinInterest([0, 0], [RANGE + INTEREST_EXIT_MARGIN_CHUNKS, 0], RANGE, true)).toBe(true);
    expect(isWithinInterest([0, 0], [0, RANGE + INTEREST_EXIT_MARGIN_CHUNKS + 1], RANGE, true)).toBe(false);
  });
});

describe("computeInterest", () => {
  test("players far apart each see only themselves and the mobs near them", () => {
    const update = interestIn(
      world({
        players: { [ALICE]: east(0), [BOB]: east(40) },
        mobs: { [SLIME]: east(2), [DEER]: east(41) },
      }),
    );
    expect(update.views.get(ALICE)).toEqual({ players: new Set([ALICE]), mobs: new Set([SLIME]) });
    expect(update.views.get(BOB)).toEqual({ players: new Set([BOB]), mobs: new Set([DEER]) });
    expect(update.mobAudiences.get(SLIME)).toEqual([ALICE]);
    expect(update.mobAudiences.get(DEER)).toEqual([BOB]);
    expect(update.playerAudiences.get(ALICE)).toEqual([ALICE]);
  });

  test("players near each other are in each other's audience, and a mob near both in both", () => {
    const update = interestIn(
      world({ players: { [ALICE]: east(0), [BOB]: east(3) }, mobs: { [SLIME]: east(2) } }),
    );
    expect(sorted(update.playerAudiences.get(ALICE))).toEqual(sorted([ALICE, BOB]));
    expect(sorted(update.playerAudiences.get(BOB))).toEqual(sorted([ALICE, BOB]));
    expect(sorted(update.mobAudiences.get(SLIME))).toEqual(sorted([ALICE, BOB]));
  });

  test("a mob nobody is near has no audience", () => {
    const update = interestIn(world({ players: { [ALICE]: east(0) }, mobs: { [SLIME]: east(30) } }));
    expect(update.mobAudiences.has(SLIME)).toBe(false);
  });

  test("each viewer's own range: a farther-streaming client sees farther", () => {
    const state = world({ players: { [ALICE]: east(0), [BOB]: east(0) }, mobs: { [SLIME]: east(9) } });
    const update = interestIn(state, new Map(), (uid) => (uid === BOB ? 12 : RANGE));
    expect(update.mobAudiences.get(SLIME)).toEqual([BOB]);
  });

  test("party members are always in range of each other, however far apart", () => {
    const update = interestIn(
      world({
        players: { [ALICE]: east(0), [BOB]: east(60), [CARA]: east(-60) },
        parties: { [ALICE]: "party-1", [BOB]: "party-1" },
      }),
    );
    expect(sorted(update.playerAudiences.get(BOB))).toEqual(sorted([ALICE, BOB]));
    expect(update.playerAudiences.get(CARA)).toEqual([CARA]);
  });

  test("a player yet to spawn sees from where they will spawn, and is seen by nobody else", () => {
    const update = interestIn(
      world({ players: { [ALICE]: east(1) }, spawning: { [BOB]: east(0) }, mobs: { [SLIME]: east(2) } }),
    );
    expect(update.views.get(BOB)!.mobs).toEqual(new Set([SLIME]));
    expect(update.views.get(BOB)!.players).toEqual(new Set([BOB, ALICE]));
    // Alice cannot see someone who stands nowhere yet
    expect(update.views.get(ALICE)!.players).toEqual(new Set([ALICE]));
  });

  test("everything in range is new on a viewer's first tick, themselves included", () => {
    const update = interestIn(world({ players: { [ALICE]: east(0), [BOB]: east(1) } }));
    expect(sorted(update.playerNewAudiences.get(ALICE))).toEqual(sorted([ALICE, BOB]));
    expect(update.outOfRange.size).toBe(0);
  });

  test("next tick, only what came into range is new", () => {
    const first = interestIn(world({ players: { [ALICE]: east(0), [BOB]: east(20) } }));
    const second = interestIn(world({ players: { [ALICE]: east(0), [BOB]: east(4) } }), first.views);
    expect(second.playerNewAudiences.get(ALICE)).toEqual([BOB]);
    expect(second.playerNewAudiences.get(BOB)).toEqual([ALICE]);
    const third = interestIn(world({ players: { [ALICE]: east(0), [BOB]: east(4) } }), second.views);
    expect(third.playerNewAudiences.size).toBe(0);
  });

  test("what walks out of range is reported to the viewer, once, after the margin", () => {
    const near = interestIn(world({ players: { [ALICE]: east(0), [BOB]: east(5) }, mobs: { [SLIME]: east(5) } }));
    // One ring past the range: still in, by the margin
    const edge = interestIn(
      world({ players: { [ALICE]: east(0), [BOB]: east(6) }, mobs: { [SLIME]: east(6) } }),
      near.views,
    );
    expect(edge.outOfRange.size).toBe(0);
    expect(sorted(edge.mobAudiences.get(SLIME))).toEqual(sorted([ALICE, BOB]));
    const gone = interestIn(
      world({ players: { [ALICE]: east(0), [BOB]: east(7) }, mobs: { [SLIME]: east(7) } }),
      edge.views,
    );
    expect(gone.outOfRange.get(ALICE)).toEqual({ players: [BOB], mobs: [SLIME] });
    expect(gone.outOfRange.get(BOB)).toEqual({ players: [ALICE], mobs: [] });
    const later = interestIn(
      world({ players: { [ALICE]: east(0), [BOB]: east(7) }, mobs: { [SLIME]: east(7) } }),
      gone.views,
    );
    expect(later.outOfRange.size).toBe(0);
  });

  test("a player who left or a mob that is gone is not reported out of range", () => {
    const before = interestIn(world({ players: { [ALICE]: east(0), [BOB]: east(1) }, mobs: { [SLIME]: east(1) } }));
    const after = interestIn(world({ players: { [ALICE]: east(0) } }), before.views);
    expect(after.outOfRange.size).toBe(0);
    expect(after.views.has(BOB)).toBe(false);
  });
});
