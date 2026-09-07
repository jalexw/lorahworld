import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import isValidGameState from "./is-valid-game-state";
import isPlayerAlive from "./isPlayerAlive";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { SuicideRequest } from "@/SocketEvents/SuicideRequest";
import { DefaultCharacterAppearance } from "@/player";
import { getPlayerHitboxCenterHeight } from "@/Combat/character-metrics";
import { PLAYER_STAT_MAX_VALUE } from "@/PlayerStats";

const UID = "11111111-1111-4111-8111-111111111111";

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

function makeBuilder(): LorahworldServerGameStateBuilder {
  return LorahworldServerGameStateBuilder.fromGameState({
    state: LorahworldServerGameStateBuilder.defaultGameState("example"),
    config: MockServerConfig,
    logger,
  });
}

function suicide(uid: string = UID): SuicideRequest {
  return { type: "suicide", uid, timestamp: Date.now() };
}

describe("suicide", () => {
  test("kills a living player outright, unmitigated by Defense, and records the death", () => {
    const builder = makeBuilder();
    builder.joinGame(joinRequestFor(UID));
    builder.spawnPlayerImmediate(UID);
    const before = builder.exportState();
    // A Defense stat that blunts ordinary hits must not matter
    before.player_stats[UID]!.defense = PLAYER_STAT_MAX_VALUE;
    before.player_positions[UID]!.position = [3, 1, -2];
    const health: number = before.player_states[UID]!.health;
    expect(health).toBeGreaterThan(0);
    expect(isPlayerAlive(before, UID)).toBeTrue();

    builder.applySuicide(suicide());

    const after = builder.exportState();
    expect(isValidGameState(after)).toBeTrue();
    expect(after.player_states[UID]!.health).toBe(0);
    expect(after.player_last_death[UID]).toBe(after.server_tick);
    expect(isPlayerAlive(after, UID)).toBeFalse();

    const log = builder.drainCombatLog();
    expect(log).toEqual([
      {
        kind: "entityDamaged",
        target: { kind: "player", uid: UID },
        source: { kind: "player", uid: UID },
        amount: health,
        position: [
          3,
          1 + getPlayerHitboxCenterHeight(after.player_appearances[UID]),
          -2,
        ],
      },
    ]);
  });

  test("the death is picked up by the ordinary respawn scheduling", () => {
    const builder = makeBuilder();
    builder.joinGame(joinRequestFor(UID));
    builder.spawnPlayerImmediate(UID);
    builder.applySuicide(suicide());
    // The loop schedules on the tick after the death (the immediate spawn's
    // own schedule entry is this tick's)
    builder.exportState().server_tick += 1;
    builder.scheduleDeadPlayerSpawns();
    const state = builder.exportState();
    expect(state.player_scheduled_spawns[UID]).toBe(
      state.server_tick + MockServerConfig.respawn_time,
    );
  });

  test("ignores a player who is already dead", () => {
    const builder = makeBuilder();
    builder.joinGame(joinRequestFor(UID));
    builder.spawnPlayerImmediate(UID);
    builder.applySuicide(suicide());
    builder.drainCombatLog();
    const deathTick: number = builder.exportState().player_last_death[UID]!;

    builder.applySuicide(suicide());

    expect(builder.drainCombatLog()).toEqual([]);
    expect(builder.exportState().player_last_death[UID]).toBe(deathTick);
  });

  test("ignores a player who has joined but not spawned", () => {
    const builder = makeBuilder();
    builder.joinGame(joinRequestFor(UID));
    builder.applySuicide(suicide());
    const state = builder.exportState();
    expect(builder.drainCombatLog()).toEqual([]);
    expect(state.player_last_death[UID]).toBeUndefined();
    expect(isValidGameState(state)).toBeTrue();
  });

  test("ignores a player who is not in the world", () => {
    const builder = makeBuilder();
    builder.applySuicide(suicide());
    expect(builder.drainCombatLog()).toEqual([]);
  });

  test("rejects a request of another type or with a malformed uid", () => {
    const builder = makeBuilder();
    expect(() =>
      builder.applySuicide({
        type: "meleeAttack",
      } as unknown as SuicideRequest),
    ).toThrow(TypeError);
    expect(() =>
      builder.applySuicide({ ...suicide(), uid: "not-a-uuid" }),
    ).toThrow(TypeError);
  });
});
