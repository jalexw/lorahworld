import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type {
  AnnounceInventoryUpdatedEvent,
  AnnouncePlayerEquipmentUpdatedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import {
  DefaultCharacterAppearance,
  type PersistedCharacterState,
} from "@lorahworld/common/player";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import { createStarterEquipment } from "@lorahworld/common/Equipment";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

function joinRequestFor(
  uid: string,
  persisted_state?: PersistedCharacterState | null,
): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `dresser-${uid.slice(0, 8)}`,
      appearance: { ...DefaultCharacterAppearance, shirtColor: "#abcdef" },
    },
    ...(persisted_state === undefined ? {} : { persisted_state }),
  };
}

interface ICaptured {
  inventories: { event: AnnounceInventoryUpdatedEvent; to_uid: string }[];
  equipment: { event: AnnouncePlayerEquipmentUpdatedEvent; to_uid?: string }[];
}

function capture() {
  const events: ICaptured = { inventories: [], equipment: [] };
  const broadcaster = createNoOpGameTickStateBroadcaster({
    inventoryUpdated: (event, to_uid) => events.inventories.push({ event, to_uid }),
    playerEquipmentUpdated: (event, to_uid) => events.equipment.push({ event, to_uid }),
  });
  return { events, broadcaster };
}

function tick(
  state: ILorahworldServerGameState,
  inputs: Parameters<typeof gameTick>[0]["inputs"],
  broadcaster: ReturnType<typeof createNoOpGameTickStateBroadcaster>,
): ILorahworldServerGameState {
  const result = gameTick({
    state,
    inputs,
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster,
    logger,
  });
  expect(isValidGameState(result.state)).toBeTrue();
  return result.state;
}

describe("Game tick equipment pipeline", () => {
  test("a first join grants the starter outfit in the character's colours and tells the world", () => {
    const uid = crypto.randomUUID();
    const { events, broadcaster } = capture();
    const state = tick(createDefaultGameState(DEFAULT_WORLD_ID), [joinRequestFor(uid)], broadcaster);

    const worn = state.player_equipment[uid];
    expect(worn?.torso?.item_type_id).toBe("cloth_shirt");
    expect(worn?.torso?.color).toBe("#abcdef");
    expect(worn?.legs?.item_type_id).toBe("cloth_pants");
    expect(worn?.feet?.item_type_id).toBe("cloth_shoes");
    expect(worn?.head).toBeNull();
    // The world hears about the newcomer's clothes (no catch-up: nobody else is in)
    expect(events.equipment).toHaveLength(1);
    expect(events.equipment[0]!.to_uid).toBeUndefined();
    expect(events.equipment[0]!.event.uid).toBe(uid);
    expect(events.equipment[0]!.event.equipment).toEqual(worn!);
  });

  test("a joiner is caught up on what everyone already there wears", () => {
    const first = crypto.randomUUID();
    const second = crypto.randomUUID();
    let state = tick(createDefaultGameState(DEFAULT_WORLD_ID), [joinRequestFor(first)], createNoOpGameTickStateBroadcaster());
    const { events, broadcaster } = capture();
    state = tick(state, [joinRequestFor(second)], broadcaster);

    const toWorld = events.equipment.filter((e) => e.to_uid === undefined);
    const toSecond = events.equipment.filter((e) => e.to_uid === second);
    expect(toWorld.map((e) => e.event.uid)).toEqual([second]);
    expect(toSecond.map((e) => e.event.uid)).toEqual([first]);
    expect(toSecond[0]!.event.equipment).toEqual(state.player_equipment[first]!);
  });

  test("persisted equipment comes back as saved; a pre-equipment save gets the starter outfit", () => {
    const uid = crypto.randomUUID();
    const saved = createStarterEquipment(DefaultCharacterAppearance, 5);
    saved.head = createInventoryItem("straw_hat", 5);
    const builder = LorahworldServerGameStateBuilder.fromGameState({
      state: createDefaultGameState(DEFAULT_WORLD_ID),
      config: server_config,
      logger,
    });
    builder.joinGame(
      joinRequestFor(uid, {
        inventory: { slots: new Array(40).fill(null) },
        stats: builder.getPlayerStats(uid),
        equipment: saved,
        skills: null,
        vitals: null,
        location: null,
      }),
    );
    expect(builder.exportState().player_equipment[uid]).toEqual(saved);

    const legacy = crypto.randomUUID();
    builder.joinGame(
      joinRequestFor(legacy, {
        inventory: { slots: new Array(40).fill(null) },
        stats: builder.getPlayerStats(legacy),
        equipment: null,
        skills: null,
        vitals: null,
        location: null,
      }),
    );
    expect(builder.exportState().player_equipment[legacy]?.torso?.item_type_id).toBe("cloth_shirt");
  });

  test("equipping a hat from the hotbar and taking the shirt off round-trip through the tick", () => {
    const uid = crypto.randomUUID();
    let state = tick(createDefaultGameState(DEFAULT_WORLD_ID), [joinRequestFor(uid)], createNoOpGameTickStateBroadcaster());
    const hat = createInventoryItem("straw_hat", 1);
    state.player_inventories[uid]!.slots[0] = hat;
    const shirt = state.player_equipment[uid]!.torso!;

    const { events, broadcaster } = capture();
    state = tick(
      state,
      [
        { type: "equipItem", uid, inventory_slot: 0, timestamp: Date.now() },
        { type: "unequipItem", uid, equipment_slot: "torso", timestamp: Date.now() },
      ],
      broadcaster,
    );

    expect(state.player_equipment[uid]!.head).toEqual(hat);
    expect(state.player_equipment[uid]!.torso).toBeNull();
    // The hat left slot 0 empty, so the shirt lands there
    expect(state.player_inventories[uid]!.slots[0]).toEqual(shirt);
    // One snapshot each, however many changes the tick saw
    expect(events.inventories).toHaveLength(1);
    expect(events.inventories[0]!.event.slots[0]).toEqual(shirt);
    expect(events.equipment).toHaveLength(1);
    expect(events.equipment[0]!.event.equipment.head).toEqual(hat);
  });

  test("worn gear is persisted with the character on leave", () => {
    const uid = crypto.randomUUID();
    const builder = LorahworldServerGameStateBuilder.fromGameState({
      state: createDefaultGameState(DEFAULT_WORLD_ID),
      config: server_config,
      logger,
    });
    builder.joinGame(joinRequestFor(uid));
    const worn = builder.exportState().player_equipment[uid]!;
    builder.leaveGame(uid);
    const snapshots = builder.drainPlayerStateSnapshots();
    expect(snapshots).toHaveLength(1);
    expect(snapshots[0]!.state.equipment).toEqual(worn);
  });
});
