import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import {
  DEFAULT_WORLD_ID,
  type InventoryOnDeathSetting,
} from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type {
  AnnounceDroppedItemUpdatedEvent,
  AnnounceInventoryUpdatedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import type { TGameTickInput } from "./TGameTickInput";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

const UID = "22222222-2222-2222-2222-222222222222";

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "death-drop-tester",
      appearance: DefaultCharacterAppearance,
    },
  };
}

/** A world with the given rule and one living player carrying gear and resources. */
function stateWithStockedPlayer(
  inventory_on_death: InventoryOnDeathSetting,
): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID, { inventory_on_death }),
    config: server_config,
    logger,
  });
  builder.joinGame(joinRequestFor(UID));
  builder.spawnPlayerImmediate(UID);
  const state = builder.exportState();
  // Die well away from the spawn area: a respawn landing within pickup
  // range of the drops would pocket them again, which is not what these
  // tests are about
  state.player_positions[UID]!.position = [120, 0, 120];
  const slots = [...state.player_inventories[UID]!.slots];
  slots[0] = createInventoryItem("stone_axe", 1, 1);
  slots[1] = createInventoryItem("dirt_block", 1, 8);
  slots[2] = createInventoryItem("berries", 1, 2);
  state.player_inventories[UID]!.slots = slots;
  // Advance one tick: a player spawned "immediately" at tick 0 still has a
  // spawn scheduled for tick 0, which would respawn them on the same tick
  // they die on
  return gameTick({
    state,
    inputs: [],
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster: createNoOpGameTickStateBroadcaster(),
    logger,
  }).state;
}

interface ICaptured {
  drops: AnnounceDroppedItemUpdatedEvent[];
  inventories: { event: AnnounceInventoryUpdatedEvent; to_uid: string }[];
}

function tick(
  state: ILorahworldServerGameState,
  inputs: readonly TGameTickInput[] = [],
): { state: ILorahworldServerGameState; captured: ICaptured } {
  const captured: ICaptured = { drops: [], inventories: [] };
  const result = gameTick({
    state,
    inputs,
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster: createNoOpGameTickStateBroadcaster({
      droppedItemUpdated: (event) => captured.drops.push(event),
      inventoryUpdated: (event, to_uid) => captured.inventories.push({ event, to_uid }),
    }),
    logger,
  });
  expect(isValidGameState(result.state)).toBeTrue();
  return { state: result.state, captured };
}

const suicide: TGameTickInput = { type: "suicide", uid: UID, timestamp: 1 };

describe("Game tick death drops", () => {
  test("in a drop_all world a killed player's stacks spill out and everyone hears about them", () => {
    const { state, captured } = tick(stateWithStockedPlayer("drop_all"), [suicide]);

    expect(state.player_states[UID]?.health).toBe(0);
    const drops = Object.values(state.dropped_items);
    expect(drops).toHaveLength(3);
    expect(drops.map((d): string => d.item.item_type_id).sort()).toEqual([
      "berries",
      "dirt_block",
      "stone_axe",
    ]);
    expect(state.player_inventories[UID]!.slots.every((slot) => slot === null)).toBeTrue();

    // One droppedItemUpdated per new drop, and the emptied inventory to its owner
    const announced = new Set(captured.drops.map((e) => e.dropped_item.dropped_item_id));
    for (const drop of drops) {
      expect(announced.has(drop.dropped_item_id)).toBeTrue();
    }
    const mine = captured.inventories.filter((i) => i.to_uid === UID);
    expect(mine).toHaveLength(1);
    expect(mine[0]!.event.slots.every((slot) => slot === null)).toBeTrue();
  });

  test("in a keep_equipment world the gear stays and the resources spill out", () => {
    const { state } = tick(stateWithStockedPlayer("keep_equipment"), [suicide]);
    expect(
      Object.values(state.dropped_items)
        .map((d): string => d.item.item_type_id)
        .sort(),
    ).toEqual(["berries", "dirt_block"]);
    expect(state.player_inventories[UID]!.slots[0]?.item_type_id).toBe("stone_axe");
  });

  test("in a keep_all world nothing is dropped", () => {
    const { state, captured } = tick(stateWithStockedPlayer("keep_all"), [suicide]);
    expect(Object.keys(state.dropped_items)).toHaveLength(0);
    expect(state.player_inventories[UID]!.slots[1]?.quantity).toBe(8);
    expect(captured.inventories.filter((i) => i.to_uid === UID)).toHaveLength(0);
  });

  test("the drops are gone from the pockets for good: the respawn does not bring them back", () => {
    let { state } = tick(stateWithStockedPlayer("drop_all"), [suicide]);
    for (let i = 0; i < server_config.respawn_time + 2; i++) {
      state = tick(state).state;
    }
    expect(state.player_states[UID]?.health).toBeGreaterThan(0);
    expect(state.player_inventories[UID]!.slots.every((slot) => slot === null)).toBeTrue();
  });

  test("an admin setInventoryOnDeath applies in game-loop order and decides the next death", () => {
    let { state } = tick(stateWithStockedPlayer("keep_all"), [
      { type: "setInventoryOnDeath", inventory_on_death: "drop_all" },
    ]);
    expect(state.inventory_on_death).toBe("drop_all");
    state = tick(state, [suicide]).state;
    expect(Object.keys(state.dropped_items)).toHaveLength(3);
  });
});
