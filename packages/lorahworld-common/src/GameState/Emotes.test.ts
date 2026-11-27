import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { PlayEmoteRequest } from "@/SocketEvents/PlayEmoteRequest";
import { DefaultCharacterAppearance } from "@/player";
import { emoteCooldownTicks, type EmoteId } from "@/Emotes";
import { setPlayerGameMode } from "./simulation/apply-admin-set-game-mode";

const UID = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const COOLDOWN_TICKS: number = emoteCooldownTicks(MockServerConfig.tickrate);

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

/** A world with each of `uids` joined and spawned. */
function world(...uids: string[]): LorahworldServerGameStateBuilder {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: LorahworldServerGameStateBuilder.defaultGameState("example"),
    config: MockServerConfig,
    logger,
  });
  for (const uid of uids) {
    builder.joinGame(joinRequestFor(uid));
    builder.spawnPlayerImmediate(uid);
  }
  return builder;
}

function emote(emote_id: EmoteId, uid: string = UID, facing_yaw: number = 0): PlayEmoteRequest {
  return { type: "playEmote", uid, emote_id, facing_yaw, timestamp: Date.now() };
}

describe("playing an emote", () => {
  test("a living player's emote is logged for the world and remembered", () => {
    const builder = world(UID);
    const tick: number = builder.exportState().server_tick;

    builder.applyPlayEmote(emote("wave", UID, 1.25));

    expect(builder.drainEmoteLog()).toEqual([
      { kind: "emotePlayed", uid: UID, emote_id: "wave", facing_yaw: 1.25 },
    ]);
    const state = builder.exportState();
    expect(state.player_emotes?.[UID]).toEqual({ emote_id: "wave", started_tick: tick });
    expect(isValidGameState(state)).toBeTrue();
    // Drained: the next tick's broadcast does not say it again
    expect(builder.drainEmoteLog()).toEqual([]);
  });

  test("a second emote inside the cooldown is dropped, one after it plays", () => {
    const builder = world(UID);
    builder.applyPlayEmote(emote("dance"));
    builder.drainEmoteLog();
    const state = builder.exportState();
    const started: number = state.server_tick;

    state.server_tick = started + COOLDOWN_TICKS - 1;
    builder.applyPlayEmote(emote("sit"));
    expect(builder.drainEmoteLog()).toEqual([]);
    expect(state.player_emotes?.[UID]?.emote_id).toBe("dance");

    state.server_tick = started + COOLDOWN_TICKS;
    builder.applyPlayEmote(emote("sit"));
    expect(builder.drainEmoteLog()).toEqual([
      { kind: "emotePlayed", uid: UID, emote_id: "sit", facing_yaw: 0 },
    ]);
  });

  test("each player's cooldown is their own", () => {
    const builder = world(UID, OTHER);
    builder.applyPlayEmote(emote("wave", UID, -0.5));
    builder.applyPlayEmote(emote("bow", OTHER, 2));
    expect(builder.drainEmoteLog()).toEqual([
      { kind: "emotePlayed", uid: UID, emote_id: "wave", facing_yaw: -0.5 },
      { kind: "emotePlayed", uid: OTHER, emote_id: "bow", facing_yaw: 2 },
    ]);
  });

  test("the facing goes out wrapped to [-π, π], the same way round", () => {
    const builder = world(UID);
    builder.applyPlayEmote(emote("point", UID, (5 * Math.PI) / 2));
    const [entry] = builder.drainEmoteLog();
    expect(entry?.facing_yaw).toBeCloseTo(Math.PI / 2, 12);
  });

  test("the dead cannot emote", () => {
    const builder = world(UID);
    builder.exportState().player_states[UID]!.health = 0;
    builder.applyPlayEmote(emote("cheer"));
    expect(builder.drainEmoteLog()).toEqual([]);
    expect(builder.exportState().player_emotes?.[UID]).toBeUndefined();
  });

  test("nor can a player who has not spawned or is not in the world", () => {
    const builder = world();
    builder.joinGame(joinRequestFor(UID)); // joined, spawn still scheduled
    builder.applyPlayEmote(emote("wave"));
    builder.applyPlayEmote(emote("wave", OTHER));
    expect(builder.drainEmoteLog()).toEqual([]);
  });

  test("a spectator's emote is dropped: announcing it would give them away", () => {
    const builder = world(UID);
    setPlayerGameMode(builder.exportState(), UID, "spectator");
    builder.applyPlayEmote(emote("wave"));
    expect(builder.drainEmoteLog()).toEqual([]);
  });

  test("leaving forgets the player's last emote", () => {
    const builder = world(UID);
    builder.applyPlayEmote(emote("wave"));
    builder.leaveGame(UID);
    expect(builder.exportState().player_emotes?.[UID]).toBeUndefined();
  });
});
