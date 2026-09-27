import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import createDefaultGameState from "./createDefaultGameState";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import giveInventoryItem from "@/tests/giveInventoryItem";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import { DefaultCharacterAppearance } from "@/player";
import type { InventoryOnDeathSetting } from "@/WorldDefinition";
import { isAdminWorldCommand } from "./admin-world-commands";
import { applyInventoryOnDeathSetting } from "./simulation/apply-set-inventory-on-death";
import { dropInventoryOnDeath } from "./simulation/apply-death-drops";
import { damagePlayer } from "./simulation/apply-damage";
import { DEATH_DROP_PICKUP_DELAY_SECONDS } from "@/Inventory/DroppedItem";
import { getDeathDropReleaseHeight } from "@/player/character-metrics";
import { secondsToTicks } from "@/Combat/combat-constants";
import isPlayerAlive from "./isPlayerAlive";

const config = MockServerConfig;
const UID = "11111111-1111-1111-1111-111111111111";

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: "doomed",
      appearance: DefaultCharacterAppearance,
    },
  };
}

/**
 * A world with the given rule and one living player at a known spot,
 * carrying an axe (gear), some dirt and some berries (resources).
 */
function builderWithStockedPlayer(inventory_on_death: InventoryOnDeathSetting): {
  builder: LorahworldServerGameStateBuilder;
  state: ILorahworldServerGameState;
} {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState("example", { inventory_on_death }),
    config,
    logger,
  });
  builder.joinGame(joinRequestFor(UID));
  builder.spawnPlayerImmediate(UID);
  const state = builder.exportState();
  state.player_positions[UID]!.position = [10, 0, -3];
  giveInventoryItem(state, UID, "stone_axe", 1, 0);
  giveInventoryItem(state, UID, "dirt_block", 12, 1);
  giveInventoryItem(state, UID, "berries", 3, 11);
  // The join logged an inventoryUpdated of its own; the tests below look
  // only at what the death logs
  builder.drainInventoryLog();
  return { builder, state };
}

/** Kill the player through the builder's own combat path (the chat's /suicide). */
function killBySuicide(builder: LorahworldServerGameStateBuilder): void {
  builder.applySuicide({ type: "suicide", uid: UID, timestamp: Date.now() });
  builder.drainCombatLog();
}

describe("death drops", () => {
  test("drop_all spills every stack out of the body the moment the player dies", () => {
    const { builder, state } = builderWithStockedPlayer("drop_all");
    killBySuicide(builder);
    expect(isPlayerAlive(state, UID)).toBeFalse();

    const drops = Object.values(state.dropped_items);
    expect(drops).toHaveLength(3);
    expect(drops.map((d): string => d.item.item_type_id).sort()).toEqual([
      "berries",
      "dirt_block",
      "stone_axe",
    ]);
    expect(drops.find((d) => d.item.item_type_id === "dirt_block")?.item.quantity).toBe(12);
    for (const drop of drops) {
      expect(drop.dropped_by_uid).toBe(UID);
      expect(drop.position[0]).toBe(10);
      expect(drop.position[2]).toBe(-3);
      expect(drop.position[1]).toBeGreaterThan(0);
      expect(drop.position[1]).toBeLessThanOrEqual(
        getDeathDropReleaseHeight(state.player_appearances[UID]) * 2,
      );
      expect(drop.velocity[1]).toBeGreaterThan(0);
      expect(drop.pickup_ready_tick).toBe(
        state.server_tick + secondsToTicks(DEATH_DROP_PICKUP_DELAY_SECONDS, config.tickrate),
      );
    }
    expect(state.player_inventories[UID]!.slots.every((slot) => slot === null)).toBeTrue();

    const log: readonly TInventoryLogEntry[] = builder.drainInventoryLog();
    expect(log.filter((e) => e.kind === "droppedItemUpdated")).toHaveLength(3);
    expect(log.filter((e) => e.kind === "inventoryUpdated" && e.uid === UID)).toHaveLength(1);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("keep_equipment spills the resources and keeps the gear", () => {
    const { builder, state } = builderWithStockedPlayer("keep_equipment");
    killBySuicide(builder);

    const dropped = Object.values(state.dropped_items)
      .map((d): string => d.item.item_type_id)
      .sort();
    expect(dropped).toEqual(["berries", "dirt_block"]);
    const slots = state.player_inventories[UID]!.slots;
    expect(slots[0]?.item_type_id).toBe("stone_axe");
    expect(slots[1]).toBeNull();
    expect(slots[11]).toBeNull();
  });

  test("keep_all drops nothing and sends no inventory update", () => {
    const { builder, state } = builderWithStockedPlayer("keep_all");
    killBySuicide(builder);

    expect(Object.keys(state.dropped_items)).toHaveLength(0);
    expect(state.player_inventories[UID]!.slots[0]?.item_type_id).toBe("stone_axe");
    expect(state.player_inventories[UID]!.slots[1]?.quantity).toBe(12);
    expect(builder.drainInventoryLog()).toEqual([]);
  });

  test("a killing blow from damage spills the pockets once; further hits on the corpse do not", () => {
    const { state } = builderWithStockedPlayer("drop_all");
    const spilled: string[] = [];
    const opts = {
      state,
      log: () => {},
      onPlayerKilled: (uid: string): void => {
        spilled.push(uid);
        dropInventoryOnDeath(
          { state, config, logger, livingPlayers: [], log: () => {} },
          uid,
        );
      },
    };
    // A hit that does not kill spills nothing
    damagePlayer(opts, UID, 1, { kind: "mob", mob_id: crypto.randomUUID() });
    expect(spilled).toEqual([]);
    expect(Object.keys(state.dropped_items)).toHaveLength(0);
    // The killing blow does, exactly once
    damagePlayer(opts, UID, 9_999, { kind: "mob", mob_id: crypto.randomUUID() });
    expect(spilled).toEqual([UID]);
    expect(Object.keys(state.dropped_items)).toHaveLength(3);
    // Already dead: ignored by the damage helper, so nothing spills twice
    damagePlayer(opts, UID, 9_999, { kind: "mob", mob_id: crypto.randomUUID() });
    expect(spilled).toEqual([UID]);
    expect(Object.keys(state.dropped_items)).toHaveLength(3);
  });

  test("the scatter direction comes from the injected roll", () => {
    const { state } = builderWithStockedPlayer("drop_all");
    const log: TInventoryLogEntry[] = [];
    dropInventoryOnDeath(
      {
        state,
        config,
        logger,
        livingPlayers: [],
        log: (entry) => log.push(entry),
        roll: () => 0.25, // a quarter turn: scatter along +Z only
      },
      UID,
    );
    expect(Object.keys(state.dropped_items)).toHaveLength(3);
    for (const drop of Object.values(state.dropped_items)) {
      expect(drop.velocity[0]).toBeCloseTo(0, 6);
      expect(drop.velocity[2]).toBeGreaterThan(0);
    }
  });

  test("a player with nothing to drop is left alone", () => {
    const { state } = builderWithStockedPlayer("drop_all");
    state.player_inventories[UID]!.slots = state.player_inventories[UID]!.slots.map(() => null);
    const log: TInventoryLogEntry[] = [];
    expect(
      dropInventoryOnDeath(
        { state, config, logger, livingPlayers: [], log: (entry) => log.push(entry) },
        UID,
      ),
    ).toBeNull();
    expect(log).toEqual([]);
  });
});

describe("applyInventoryOnDeathSetting", () => {
  test("switches the world's rule and reports the previous one", () => {
    const state = createDefaultGameState("example");
    expect(state.inventory_on_death).toBe("keep_all");
    const result = applyInventoryOnDeathSetting({
      state,
      inventory_on_death: "keep_equipment",
    });
    expect(result).toEqual({ previous: "keep_all", inventory_on_death: "keep_equipment" });
    expect(state.inventory_on_death).toBe("keep_equipment");
    expect(isValidGameState(state)).toBeTrue();
  });

  test("the builder applies the admin command and the next death follows it", () => {
    const { builder, state } = builderWithStockedPlayer("keep_all");
    const command = { type: "setInventoryOnDeath", inventory_on_death: "drop_all" } as const;
    expect(isAdminWorldCommand(command)).toBeTrue();
    expect(builder.applySetInventoryOnDeath(command)).toEqual({
      previous: "keep_all",
      inventory_on_death: "drop_all",
    });
    killBySuicide(builder);
    expect(Object.keys(state.dropped_items)).toHaveLength(3);
  });
});
