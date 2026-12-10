// GameTickInterest.test.ts
//
// Real ticks with the game loop's interest kept across them (see
// interest/): each player hears only of the players and mobs in range of
// them, a player's state goes out when it changes (or to whoever just came
// into range), and a player is told to forget what went out of range.

import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { getMobTypeDefinition, type ServerMobState } from "@lorahworld/common/Combat";
import type {
  AnnounceEntitiesOutOfRangeEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import ServerConfigLoader from "@/tests/test-config";
import gameTick from "./game-tick";
import type { TBroadcastAudience } from "./IGameTickStateBroadcaster";
import { BroadcastInterest } from "./interest";

const server_config = ServerConfigLoader.load();
const logger: ILogger = { log: () => {}, verbose: () => {}, warn: console.warn, error: console.error };

const ALICE = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";
const SLIME_BY_ALICE = "33333333-3333-4333-8333-333333333333";
const SLIME_BY_BOB = "44444444-4444-4444-8444-444444444444";

/** Fifty chunks east: far out of anyone's range. */
const FAR = server_config.chunk_size * 50;

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
  };
}

function slime(mob_id: string, x: number): ServerMobState {
  return {
    mob_id,
    mob_type_id: "slime",
    position: [x, 0, 5],
    velocity: [0, 0, 0],
    health: getMobTypeDefinition("slime").max_health,
    facing_yaw: 0,
    wander_yaw: 0,
    next_wander_tick: Number.MAX_SAFE_INTEGER,
  };
}

/** Alice at the origin and Bob `bobX` east of her, each with a slime a step away. */
function world(bobX: number): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  for (const uid of [ALICE, BOB]) {
    builder.joinGame(joinRequestFor(uid));
    builder.spawnPlayerImmediate(uid);
  }
  const state = builder.exportState();
  state.player_positions[ALICE]!.position = [5, 0, 5];
  state.player_positions[BOB]!.position = [bobX + 5, 0, 5];
  state.mobs[SLIME_BY_ALICE] = slime(SLIME_BY_ALICE, 8);
  state.mobs[SLIME_BY_BOB] = slime(SLIME_BY_BOB, bobX + 8);
  return state;
}

interface ISent {
  moved: Map<string, TBroadcastAudience | undefined>;
  states: Map<string, TBroadcastAudience | undefined>;
  mobs: Map<string, TBroadcastAudience | undefined>;
  outOfRange: Map<string, AnnounceEntitiesOutOfRangeEvent>;
}

function tick(state: ILorahworldServerGameState, interest: BroadcastInterest) {
  const sent: ISent = { moved: new Map(), states: new Map(), mobs: new Map(), outOfRange: new Map() };
  const result = gameTick({
    state,
    inputs: [],
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster: createNoOpGameTickStateBroadcaster({
      playerMoved: (event, audience) => sent.moved.set(event.uid, audience),
      playerStateUpdated: (event, audience) => sent.states.set(event.uid, audience),
      mobStateUpdated: (event, audience) => sent.mobs.set(event.mob_id, audience),
      entitiesOutOfRange: (event, to_uid) => sent.outOfRange.set(to_uid, event),
    }),
    logger,
    broadcast_interest: interest,
  });
  return { state: result.state, sent };
}

/** Who an audience reaches, the whole world (undefined) spelled out. */
function reached(audience: TBroadcastAudience | undefined): string[] {
  if (audience === undefined) {
    return [ALICE, BOB].sort();
  }
  return (typeof audience === "string" ? [audience] : [...audience]).sort();
}

describe("Game tick interest management", () => {
  test("players far apart hear only of themselves and the mobs near them", () => {
    const { sent } = tick(world(FAR), new BroadcastInterest());
    expect(reached(sent.moved.get(ALICE))).toEqual([ALICE]);
    expect(reached(sent.moved.get(BOB))).toEqual([BOB]);
    expect(reached(sent.mobs.get(SLIME_BY_ALICE))).toEqual([ALICE]);
    expect(reached(sent.mobs.get(SLIME_BY_BOB))).toEqual([BOB]);
    expect(reached(sent.states.get(ALICE))).toEqual([ALICE]);
    expect(reached(sent.states.get(BOB))).toEqual([BOB]);
  });

  test("players near each other hear of everything, through the world's room", () => {
    const { sent } = tick(world(server_config.chunk_size), new BroadcastInterest());
    expect(sent.moved.get(ALICE)).toBeUndefined();
    expect(sent.moved.has(ALICE)).toBe(true);
    expect(sent.mobs.has(SLIME_BY_BOB)).toBe(true);
    expect(sent.mobs.get(SLIME_BY_BOB)).toBeUndefined();
  });

  test("a player's state goes out on arrival, then only when it changes", () => {
    const interest = new BroadcastInterest();
    const first = tick(world(FAR), interest);
    expect(first.sent.states.has(ALICE)).toBe(true);

    const second = tick(first.state, interest);
    expect(second.sent.states.has(ALICE)).toBe(false);
    expect(second.sent.states.has(BOB)).toBe(false);
    // Where they are and the mobs near them still go out every tick
    expect(second.sent.moved.has(ALICE)).toBe(true);
    expect(second.sent.mobs.has(SLIME_BY_ALICE)).toBe(true);

    second.state.player_states[ALICE]!.health -= 5;
    const third = tick(second.state, interest);
    expect(reached(third.sent.states.get(ALICE))).toEqual([ALICE]);
    expect(third.sent.states.has(BOB)).toBe(false);
  });

  test("coming into range sends the newcomer's state, unchanged as it is, to whoever just saw them", () => {
    const interest = new BroadcastInterest();
    const first = tick(world(FAR), interest);
    const settled = tick(first.state, interest).state;
    // Bob comes over to Alice
    settled.player_positions[BOB]!.position = [15, 0, 5];
    const { sent } = tick(settled, interest);
    expect(reached(sent.states.get(BOB))).toEqual([ALICE]);
    expect(reached(sent.states.get(ALICE))).toEqual([BOB]);
    expect(sent.moved.get(BOB)).toBeUndefined();
    expect(sent.moved.has(BOB)).toBe(true);
  });

  test("walking out of range tells each player what to forget, once", () => {
    const interest = new BroadcastInterest();
    const near = tick(world(server_config.chunk_size), interest).state;
    // Bob runs far off, and his slime follows him there
    near.player_positions[BOB]!.position = [FAR, 0, 5];
    near.mobs[SLIME_BY_BOB]!.position = [FAR + 3, 0, 5];
    const apart = tick(near, interest);
    expect(apart.sent.outOfRange.get(ALICE)).toMatchObject({
      type: "entitiesOutOfRange",
      world: DEFAULT_WORLD_ID,
      players: [BOB],
      mobs: [SLIME_BY_BOB],
    });
    expect(apart.sent.outOfRange.get(BOB)).toMatchObject({ players: [ALICE], mobs: [SLIME_BY_ALICE] });
    expect(reached(apart.sent.moved.get(BOB))).toEqual([BOB]);

    const later = tick(apart.state, interest);
    expect(later.sent.outOfRange.size).toBe(0);
  });

  test("party members hear of each other wherever they are in the world", () => {
    const state = world(FAR);
    state.player_parties = { [ALICE]: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", [BOB]: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" };
    const { sent } = tick(state, new BroadcastInterest());
    expect(reached(sent.moved.get(BOB))).toEqual([ALICE, BOB].sort());
    expect(reached(sent.states.get(BOB))).toEqual([ALICE, BOB].sort());
    // ...but not of the mobs about each other
    expect(reached(sent.mobs.get(SLIME_BY_BOB))).toEqual([BOB]);
  });
});
