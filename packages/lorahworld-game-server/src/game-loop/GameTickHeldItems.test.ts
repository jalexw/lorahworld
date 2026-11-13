import { describe, expect, test } from "bun:test";
import {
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
  AnnouncePlayerHeldItemUpdatedEvent,
  SelectHeldItemRequest,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance, type PersistedCharacterState } from "@lorahworld/common/player";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

/** A character saved with three torches in hotbar slot 0 and a sword in slot 2. */
function torchBearer(): PersistedCharacterState {
  const slots = new Array(40).fill(null);
  slots[0] = createInventoryItem("torch", 1, 3);
  slots[2] = createInventoryItem("iron_sword", 1);
  return {
    inventory: { slots },
    stats: createDefaultPlayerStats(),
    equipment: null,
    skills: null,
    vitals: null,
    location: null,
  };
}

function joinRequestFor(uid: string, persisted_state?: PersistedCharacterState): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `bearer-${uid.slice(0, 8)}`,
      appearance: DefaultCharacterAppearance,
    },
    ...(persisted_state === undefined ? {} : { persisted_state }),
  };
}

function selectHeldItem(uid: string, hotbar_slot: number): SelectHeldItemRequest {
  return { type: "selectHeldItem", uid, hotbar_slot, timestamp: Date.now() };
}

function capture() {
  const events: { event: AnnouncePlayerHeldItemUpdatedEvent; to_uid?: string }[] = [];
  const broadcaster = createNoOpGameTickStateBroadcaster({
    playerHeldItemUpdated: (event, to_uid) => events.push({ event, to_uid }),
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

describe("Game tick held item pipeline", () => {
  test("a joiner holding a torch is seen holding it, and a later joiner is caught up", () => {
    const bearer = crypto.randomUUID();
    const { events, broadcaster } = capture();
    let state = tick(createDefaultGameState(DEFAULT_WORLD_ID), [joinRequestFor(bearer, torchBearer())], broadcaster);
    expect(events.map((e) => [e.event.uid, e.event.item_type_id, e.to_uid])).toEqual([
      [bearer, "torch", undefined],
    ]);

    const newcomer = crypto.randomUUID();
    const later = capture();
    state = tick(state, [joinRequestFor(newcomer)], later.broadcaster);
    expect(later.events.map((e) => [e.event.uid, e.event.item_type_id, e.to_uid])).toEqual([
      [bearer, "torch", newcomer],
    ]);
    expect(state.player_held_items?.[newcomer]?.item_type_id).toBeNull();
  });

  test("selecting a slot holds what the server's inventory has there, once per tick", () => {
    const bearer = crypto.randomUUID();
    let state = tick(
      createDefaultGameState(DEFAULT_WORLD_ID),
      [joinRequestFor(bearer, torchBearer())],
      createNoOpGameTickStateBroadcaster(),
    );
    const { events, broadcaster } = capture();
    // Flicking through the hotbar within one tick: the world hears where the hand ended up
    state = tick(state, [selectHeldItem(bearer, 1), selectHeldItem(bearer, 2)], broadcaster);
    expect(events.map((e) => [e.event.uid, e.event.item_type_id])).toEqual([[bearer, "iron_sword"]]);
    expect(state.player_held_items?.[bearer]).toEqual({ hotbar_slot: 2, item_type_id: "iron_sword" });
  });

  test("the held stack going (used up, thrown, moved) empties the hand for everyone", () => {
    const bearer = crypto.randomUUID();
    let state = tick(
      createDefaultGameState(DEFAULT_WORLD_ID),
      [joinRequestFor(bearer, torchBearer())],
      createNoOpGameTickStateBroadcaster(),
    );
    // Whatever took it, the slot is empty by the end of the tick
    state.player_inventories[bearer]!.slots[0] = null;
    const { events, broadcaster } = capture();
    state = tick(state, [], broadcaster);
    expect(events.map((e) => [e.event.uid, e.event.item_type_id])).toEqual([[bearer, null]]);
    // And nothing more is said while nothing changes
    const quiet = capture();
    tick(state, [], quiet.broadcaster);
    expect(quiet.events).toHaveLength(0);
  });
});
