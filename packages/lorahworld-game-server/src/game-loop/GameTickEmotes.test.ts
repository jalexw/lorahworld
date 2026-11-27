import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import type {
  AnnouncePlayerEmotedEvent,
  PlayEmoteRequest,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { emoteCooldownTicks, type EmoteId } from "@lorahworld/common/Emotes";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type { TGameTickInput } from "./TGameTickInput";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `dancer-${uid.slice(0, 8)}`,
      appearance: DefaultCharacterAppearance,
    },
  };
}

/** A world with each of `uids` joined and standing spawned. */
function worldWith(...uids: string[]): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  for (const uid of uids) {
    builder.joinGame(joinRequestFor(uid));
    builder.spawnPlayerImmediate(uid);
  }
  return builder.exportState();
}

function emote(uid: string, emote_id: EmoteId, facing_yaw: number = 0): PlayEmoteRequest {
  return { type: "playEmote", uid, emote_id, facing_yaw, timestamp: Date.now() };
}

/** Run a tick, returning the next state and the emotes it announced. */
function tick(
  state: ILorahworldServerGameState,
  inputs: readonly TGameTickInput[],
): { state: ILorahworldServerGameState; emoted: AnnouncePlayerEmotedEvent[] } {
  const emoted: AnnouncePlayerEmotedEvent[] = [];
  const result = gameTick({
    state,
    inputs: [...inputs],
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster: createNoOpGameTickStateBroadcaster({
      playerEmoted: (event) => emoted.push(event),
    }),
    logger,
  });
  expect(isValidGameState(result.state)).toBeTrue();
  return { state: result.state, emoted };
}

describe("Game tick emote pipeline", () => {
  test("an emote is announced to the world with its facing and the tick it happened on", () => {
    const dancer = crypto.randomUUID();
    const before = worldWith(dancer);
    const server_tick: number = before.server_tick;

    const { state, emoted } = tick(before, [emote(dancer, "dance", -2)]);

    expect(emoted).toEqual([
      {
        type: "playerEmoted",
        world: DEFAULT_WORLD_ID,
        uid: dancer,
        emote_id: "dance",
        facing_yaw: -2,
        server_tick: state.server_tick,
      },
    ]);
    expect(state.player_emotes?.[dancer]).toEqual({ emote_id: "dance", started_tick: server_tick });
  });

  test("a flurry of emotes inside the cooldown is announced once", () => {
    const dancer = crypto.randomUUID();
    let { state, emoted } = tick(worldWith(dancer), [
      emote(dancer, "wave"),
      emote(dancer, "cheer"),
      emote(dancer, "bow"),
    ]);
    expect(emoted.map((e) => e.emote_id)).toEqual(["wave"]);

    // Still inside the cooldown the next tick
    ({ state, emoted } = tick(state, [emote(dancer, "clap")]));
    expect(emoted).toEqual([]);

    // Past it, the next one plays
    state.server_tick += emoteCooldownTicks(server_config.tickrate);
    ({ state, emoted } = tick(state, [emote(dancer, "clap")]));
    expect(emoted.map((e) => e.emote_id)).toEqual(["clap"]);
  });

  test("an emote from a player leaving on the same tick is not announced", () => {
    const dancer = crypto.randomUUID();
    const { emoted } = tick(worldWith(dancer), [
      emote(dancer, "wave"),
      { type: "playerLeft", server_tick: 0, uid: dancer },
    ]);
    expect(emoted).toEqual([]);
  });

  test("a spectator's emote is not announced", () => {
    const watcher = crypto.randomUUID();
    const state = worldWith(watcher);
    state.player_game_modes = { [watcher]: "spectator" };
    const { emoted } = tick(state, [emote(watcher, "wave")]);
    expect(emoted).toEqual([]);
  });
});
