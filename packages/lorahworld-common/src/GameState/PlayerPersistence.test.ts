import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import {
  DefaultCharacterAppearance,
  type PersistedCharacterState,
} from "@/player";
import { createEmptyInventorySlots } from "@/Inventory/inventory-slots";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import { createDefaultPlayerStats } from "@/PlayerStats/PlayerStatsSchema";
import { snapshotAllPlayerStates } from "./player-persistence";
import isPlayerAlive from "./isPlayerAlive";

const WORLD = "lorahworld";

function joinRequest(
  uid: string,
  persisted_state?: PersistedCharacterState | null,
): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "traveller",
      appearance: DefaultCharacterAppearance,
    },
    ...(persisted_state === undefined ? {} : { persisted_state }),
  };
}

function persistedState(
  overrides: Partial<PersistedCharacterState> = {},
): PersistedCharacterState {
  const slots = createEmptyInventorySlots();
  slots[3] = createInventoryItem("dirt_block", 1, 7);
  const stats = createDefaultPlayerStats();
  stats.attack = stats.attack + 2;
  return {
    inventory: { slots },
    stats,
    equipment: null,
    skills: null,
    vitals: { health: 3, mana: 4 },
    location: { world_id: WORLD, position: [12, 0, -5] },
    ...overrides,
  };
}

function builderFor(world: string = WORLD) {
  return LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: world,
    config: MockServerConfig,
    logger,
  });
}

describe("player persistence", () => {
  test("a character joining with persisted state resumes it on their first spawn", () => {
    const uid = crypto.randomUUID();
    const builder = builderFor();
    builder.joinGame(joinRequest(uid, persistedState()));
    builder.spawnPlayerImmediate(uid);
    const state = builder.exportState();

    expect(isPlayerAlive(state, uid)).toBeTrue();
    expect(state.player_positions[uid]?.position).toEqual([12, 0, -5]);
    expect(state.player_states[uid]?.health).toBe(3);
    expect(state.player_states[uid]?.mana).toBe(4);
    expect(state.player_inventories[uid]?.slots[3]?.item_type_id).toBe("dirt_block");
    expect(state.player_inventories[uid]?.slots[3]?.quantity).toBe(7);
    expect(state.player_stats[uid]?.attack).toBe(createDefaultPlayerStats().attack + 2);
    // The resume record is consumed by the spawn
    expect(state.player_resume_states[uid]).toBeUndefined();
  });

  test("a character with nothing persisted starts fresh", () => {
    const uid = crypto.randomUUID();
    const builder = builderFor();
    builder.joinGame(joinRequest(uid, null));
    builder.spawnPlayerImmediate(uid);
    const state = builder.exportState();
    expect(state.player_states[uid]?.health).toBe(state.player_states[uid]?.max_health);
    expect(state.player_inventories[uid]?.slots.every((s) => s === null)).toBeTrue();
    expect(state.player_stats[uid]).toEqual(createDefaultPlayerStats());
  });

  test("a location saved in another world is ignored, but the vitals still resume", () => {
    const uid = crypto.randomUUID();
    const builder = builderFor();
    builder.joinGame(
      joinRequest(
        uid,
        persistedState({ location: { world_id: "dungeon", position: [12, 0, -5] } }),
      ),
    );
    builder.spawnPlayerImmediate(uid);
    const state = builder.exportState();
    expect(state.player_positions[uid]?.position).not.toEqual([12, 0, -5]);
    expect(state.player_states[uid]?.health).toBe(3);
  });

  test("a character that left dead rejoins as a full fresh spawn with their items", () => {
    const uid = crypto.randomUUID();
    const builder = builderFor();
    builder.joinGame(joinRequest(uid, persistedState({ vitals: null, location: null })));
    builder.spawnPlayerImmediate(uid);
    const state = builder.exportState();
    expect(state.player_states[uid]?.health).toBe(state.player_states[uid]?.max_health);
    expect(state.player_inventories[uid]?.slots[3]?.quantity).toBe(7);
  });

  test("resumed vitals are capped at the character's maximums", () => {
    const uid = crypto.randomUUID();
    const builder = builderFor();
    builder.joinGame(
      joinRequest(uid, persistedState({ vitals: { health: 99_999, mana: 99_999 } })),
    );
    builder.spawnPlayerImmediate(uid);
    const state = builder.exportState();
    expect(state.player_states[uid]?.health).toBe(state.player_states[uid]!.max_health);
    expect(state.player_states[uid]?.mana).toBe(state.player_states[uid]!.max_mana);
  });

  test("leaving snapshots a living player's inventory, stats, vitals and location", () => {
    const uid = crypto.randomUUID();
    const builder = builderFor();
    const join = joinRequest(uid, persistedState());
    builder.joinGame(join);
    builder.spawnPlayerImmediate(uid);
    builder.leaveGame(uid);

    const snapshots = builder.drainPlayerStateSnapshots();
    expect(snapshots.length).toBe(1);
    const snapshot = snapshots[0]!;
    expect(snapshot.uid).toBe(uid);
    expect(snapshot.character_id).toBe(join.character.character_id);
    expect(snapshot.state.vitals).toEqual({ health: 3, mana: 4 });
    expect(snapshot.state.location).toEqual({ world_id: WORLD, position: [12, 0, -5] });
    expect(snapshot.state.inventory.slots[3]?.quantity).toBe(7);
    expect(snapshot.state.stats.attack).toBe(createDefaultPlayerStats().attack + 2);
    // Drained once
    expect(builder.drainPlayerStateSnapshots().length).toBe(0);
    // And gone from the state
    const state = builder.exportState();
    expect(state.player_resume_states[uid]).toBeUndefined();
    expect(state.player_inventories[uid]).toBeUndefined();
  });

  test("leaving before the first spawn keeps the vitals and spot it was to resume", () => {
    // Otherwise a quick join and leave (or an autosave in that moment)
    // would send the character back to the spawn at full health
    const uid = crypto.randomUUID();
    const builder = builderFor();
    builder.joinGame(joinRequest(uid, persistedState()));
    expect(snapshotAllPlayerStates(builder.exportState())[0]?.state.vitals).toEqual({
      health: 3,
      mana: 4,
    });
    builder.leaveGame(uid);
    const [snapshot] = builder.drainPlayerStateSnapshots();
    expect(snapshot?.state.vitals).toEqual({ health: 3, mana: 4 });
    expect(snapshot?.state.location).toEqual({ world_id: WORLD, position: [12, 0, -5] });
    expect(snapshot?.state.inventory.slots[3]?.quantity).toBe(7);
  });

  test("leaving before the first spawn with nothing to resume snapshots no vitals or location", () => {
    const uid = crypto.randomUUID();
    const builder = builderFor();
    // Left dead last time: they come back as a fresh spawn
    builder.joinGame(joinRequest(uid, persistedState({ vitals: null, location: null })));
    builder.leaveGame(uid);
    const [snapshot] = builder.drainPlayerStateSnapshots();
    expect(snapshot?.state.vitals).toBeNull();
    expect(snapshot?.state.location).toBeNull();
    expect(snapshot?.state.inventory.slots[3]?.quantity).toBe(7);
  });

  test("snapshotAllPlayerStates covers every joined player", () => {
    const a = crypto.randomUUID();
    const b = crypto.randomUUID();
    const builder = builderFor();
    builder.joinGame(joinRequest(a));
    builder.joinGame(joinRequest(b));
    builder.spawnPlayerImmediate(a);
    const snapshots = snapshotAllPlayerStates(builder.exportState());
    expect(snapshots.map((s) => s.uid).sort()).toEqual([a, b].sort());
    expect(snapshots.find((s) => s.uid === a)?.state.vitals).not.toBeNull();
    expect(snapshots.find((s) => s.uid === b)?.state.vitals).toBeNull();
  });
});
