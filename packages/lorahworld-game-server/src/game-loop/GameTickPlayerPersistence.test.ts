import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  type IPlayerStateSnapshot,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type { WorldJoinRequest } from "@lorahworld/common/SocketEvents";
import {
  DefaultCharacterAppearance,
  type PersistedCharacterState,
} from "@lorahworld/common/player";
import {
  createEmptyInventorySlots,
  createInventoryItem,
} from "@lorahworld/common/Inventory";
import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

function joinRequestFor(
  uid: string,
  persisted_state?: PersistedCharacterState,
): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "persistence-tester",
      appearance: DefaultCharacterAppearance,
    },
    ...(persisted_state ? { persisted_state } : {}),
  };
}

function stateWithSpawnedPlayer(uid: string): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  return builder.exportState();
}

describe("game tick player state persistence", () => {
  test("a leave hands the departed player's state to onPlayerStateSnapshots", () => {
    const uid = crypto.randomUUID();
    const state = stateWithSpawnedPlayer(uid);
    state.player_inventories[uid]!.slots[1] = createInventoryItem("berries", 1, 5);
    const character_id: string = state.player_character_ids[uid]!;
    const position: [number, number, number] = [
      ...state.player_positions[uid]!.position,
    ];
    const health: number = state.player_states[uid]!.health;

    const reported: IPlayerStateSnapshot[][] = [];
    const result = gameTick({
      state,
      inputs: [{ type: "playerLeft", uid, server_tick: 0 }],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster(),
      hooks: {
        onPlayerStateSnapshots: (snapshots) => reported.push([...snapshots]),
      },
      logger,
    });

    expect(reported).toHaveLength(1);
    const [snapshot] = reported[0]!;
    expect(snapshot?.uid).toBe(uid);
    expect(snapshot?.character_id).toBe(character_id);
    expect(snapshot?.state.inventory.slots[1]?.quantity).toBe(5);
    expect(snapshot?.state.vitals?.health).toBe(health);
    expect(snapshot?.state.location).toEqual({
      world_id: DEFAULT_WORLD_ID,
      position,
    });
    expect(result.state.users).not.toContain(uid);
  });

  test("the hook is not fired on a tick nobody leaves", () => {
    const uid = crypto.randomUUID();
    let fired = 0;
    gameTick({
      state: stateWithSpawnedPlayer(uid),
      inputs: [],
      server_config,
      world_id: DEFAULT_WORLD_ID,
      world_time_epoch_ms: Date.now(),
      broadcaster: createNoOpGameTickStateBroadcaster(),
      hooks: { onPlayerStateSnapshots: () => fired++ },
      logger,
    });
    expect(fired).toBe(0);
  });

  test("a join with persisted state spawns the player back where they were, with their things", () => {
    const uid = crypto.randomUUID();
    const slots = createEmptyInventorySlots();
    slots[0] = createInventoryItem("stone_axe", 1, 1);
    const persisted: PersistedCharacterState = {
      inventory: { slots },
      stats: createDefaultPlayerStats(),
      equipment: null,
      skills: null,
      vitals: { health: 13, mana: 21 },
      location: { world_id: DEFAULT_WORLD_ID, position: [30, 0, -30] },
    };
    let state = createDefaultGameState(DEFAULT_WORLD_ID);
    const ticksUntilSpawn: number = server_config.respawn_time + 2;
    for (let i = 0; i < ticksUntilSpawn; i++) {
      state = gameTick({
        state,
        inputs: i === 0 ? [joinRequestFor(uid, persisted)] : [],
        server_config,
        world_id: DEFAULT_WORLD_ID,
        world_time_epoch_ms: Date.now(),
        broadcaster: createNoOpGameTickStateBroadcaster(),
        logger,
      }).state;
    }
    expect(state.player_states[uid]?.health).toBe(13);
    expect(state.player_states[uid]?.mana).toBeGreaterThanOrEqual(21);
    const [x, , z] = state.player_positions[uid]!.position;
    expect(x).toBeCloseTo(30, 3);
    expect(z).toBeCloseTo(-30, 3);
    expect(state.player_inventories[uid]?.slots[0]?.item_type_id).toBe("stone_axe");
    expect(state.player_resume_states[uid]).toBeUndefined();
  });
});
