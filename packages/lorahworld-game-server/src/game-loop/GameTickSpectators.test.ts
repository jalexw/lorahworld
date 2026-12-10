import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  isValidGameState,
  type ILorahworldServerGameState,
  type TAdminPlayerCommandResult,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type { TBroadcastAudience } from "./IGameTickStateBroadcaster";
import type { WorldJoinRequest } from "@lorahworld/common/SocketEvents";
import type { TGameTickInput } from "./TGameTickEvaluator";
import {
  DefaultCharacterAppearance,
  type PlayerMovementEvent,
  type PlayerStateUpdatedEvent,
} from "@lorahworld/common/player";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import { getWorldBlock } from "@lorahworld/common/Blocks";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

const SPECTATOR = "11111111-1111-4111-8111-111111111111";
const PLAYER = "22222222-2222-4222-8222-222222222222";

function joinRequestFor(uid: string, extra: Partial<WorldJoinRequest> = {}): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
    ...extra,
  };
}

/** The would-be spectator a step from the player, both stocked with dirt. */
function twoPlayers(): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  for (const [uid, z] of [[SPECTATOR, 0.5], [PLAYER, 2]] as const) {
    builder.joinGame(joinRequestFor(uid));
    builder.spawnPlayerImmediate(uid);
    const state = builder.exportState();
    state.player_positions[uid]!.position = [0.5, 0, z];
    state.player_inventories[uid]!.slots[0] = createInventoryItem("dirt_block", Date.now(), 8);
  }
  return builder.exportState();
}

function tick(state: ILorahworldServerGameState, inputs: TGameTickInput[]) {
  const moved: { event: PlayerMovementEvent; to_uid: TBroadcastAudience | undefined }[] = [];
  const states: PlayerStateUpdatedEvent[] = [];
  const results: TAdminPlayerCommandResult[] = [];
  const result = gameTick({
    state,
    inputs,
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster: createNoOpGameTickStateBroadcaster({
      playerMoved: (event, to_uid) => moved.push({ event, to_uid }),
      playerStateUpdated: (event) => states.push(event),
    }),
    logger,
    hooks: {
      onAdminPlayerCommandResults: (batch) => results.push(...batch),
    },
  });
  return { state: result.state, moved, states, results };
}

describe("Game tick spectators", () => {
  test("switching to spectator is answered, and from that tick only they hear where they are", () => {
    const { state, moved, states, results } = tick(twoPlayers(), [
      { type: "setGameMode", request_id: "mode-1", uid: SPECTATOR, game_mode: "spectator" },
    ]);
    expect(isValidGameState(state)).toBeTrue();
    expect(results).toEqual([
      { request_id: "mode-1", ok: true, type: "setGameMode", uid: SPECTATOR, game_mode: "spectator", previous: "survival" },
    ]);
    expect(moved.map(({ event, to_uid }) => [event.uid, to_uid])).toEqual(
      expect.arrayContaining([
        [SPECTATOR, SPECTATOR],
        [PLAYER, undefined],
      ]),
    );
    // Everyone is told the mode, so every client can hide them
    expect(states.find((event) => event.uid === SPECTATOR)?.game_mode).toBe("spectator");
    expect(states.find((event) => event.uid === PLAYER)?.game_mode).toBeUndefined();

    const back = tick(state, [
      { type: "setGameMode", request_id: "mode-2", uid: SPECTATOR, game_mode: "survival" },
    ]);
    expect(back.moved.find(({ event }) => event.uid === SPECTATOR)?.to_uid).toBeUndefined();
    expect(back.states.find((event) => event.uid === SPECTATOR)?.game_mode).toBeUndefined();
  });

  test("a spectator's blows and block placements never reach the world", () => {
    const { state } = tick(twoPlayers(), [
      { type: "setGameMode", request_id: "mode-1", uid: SPECTATOR, game_mode: "spectator" },
    ]);
    const health: number = state.player_states[PLAYER]!.health;
    const after = tick(state, [
      { type: "meleeAttack", uid: SPECTATOR, yaw: 0, timestamp: 1 },
      {
        type: "placeBlock",
        uid: SPECTATOR,
        position: [2, 0, 0],
        block_type: "DIRT",
        inventory_slot: 0,
        timestamp: 1,
      },
    ]).state;
    expect(after.player_states[PLAYER]!.health).toBe(health);
    expect(getWorldBlock(after.blocks, [2, 0, 0])).toBeUndefined();

    // The same placement from a survival player goes through
    const built = tick(after, [
      {
        type: "placeBlock",
        uid: PLAYER,
        position: [2, 0, 1],
        block_type: "DIRT",
        inventory_slot: 0,
        timestamp: 2,
      },
    ]).state;
    expect(getWorldBlock(built.blocks, [2, 0, 1])?.block_type).toBe("DIRT");
  });
});
