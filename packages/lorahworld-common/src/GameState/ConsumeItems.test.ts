import { describe, it, expect } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import giveInventoryItem from "@/tests/giveInventoryItem";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { DefaultCharacterAppearance } from "@/player";
import { countItemsOfType } from "@/Inventory/inventory-slots";
import {
  BERRIES_HEAL_AMOUNT,
  BERRIES_HEAL_DURATION_SECONDS,
  ITEM_TYPES,
} from "@/Inventory/item-type-registry";
import { secondsToTicks } from "@/Combat/combat-constants";
import { isValidGameState } from "./is-valid-game-state";
import { healthRegenForFood, stackHealthRegen } from "./simulation/apply-consume-item";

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

/** A spawned player holding `berries` berries in hotbar slot 0, hurt to `health`. */
function woundedPlayerWithBerries(
  berries: number,
  health: number,
): LorahworldServerGameStateBuilder {
  const builder = makeBuilder();
  builder.joinGame(joinRequestFor(UID));
  builder.spawnPlayerImmediate(UID);
  const state = builder.exportState();
  giveInventoryItem(state, UID, "berries", berries, 0);
  state.player_states[UID]!.health = health;
  builder.drainInventoryLog();
  return builder;
}

function eat(builder: LorahworldServerGameStateBuilder, slot: number = 0): void {
  builder.applyConsumeInventoryItem({
    type: "consumeInventoryItem",
    uid: UID,
    slot,
    timestamp: Date.now(),
  });
}

/** Run the health regen step for `ticks` ticks, advancing the clock. */
function advance(builder: LorahworldServerGameStateBuilder, ticks: number): void {
  const state = builder.exportState();
  for (let i = 0; i < ticks; i++) {
    builder.regenerateHealth();
    state.server_tick += 1;
  }
}

const HEAL_TICKS = secondsToTicks(
  BERRIES_HEAL_DURATION_SECONDS,
  MockServerConfig.tickrate,
);

describe("food registry", () => {
  it("berries are food that heals over a few seconds", () => {
    const action = ITEM_TYPES.berries.use_action;
    expect(action?.kind).toBe("consume");
    if (action?.kind !== "consume") throw new Error("unreachable");
    expect(action.heal_amount).toBe(BERRIES_HEAL_AMOUNT);
    expect(action.heal_duration_seconds).toBe(BERRIES_HEAL_DURATION_SECONDS);
    expect(action.heal_amount).toBeGreaterThan(0);
    expect(action.heal_duration_seconds).toBeGreaterThan(1);
    const regen = healthRegenForFood(action, MockServerConfig.tickrate);
    expect(regen.remaining).toBe(BERRIES_HEAL_AMOUNT);
    expect(regen.per_tick * HEAL_TICKS).toBeCloseTo(BERRIES_HEAL_AMOUNT, 6);
  });

  it("stacking keeps every point owed and the faster rate", () => {
    expect(stackHealthRegen(undefined, { remaining: 5, per_tick: 1 })).toEqual({
      remaining: 5,
      per_tick: 1,
    });
    expect(
      stackHealthRegen({ remaining: 3, per_tick: 0.5 }, { remaining: 5, per_tick: 1 }),
    ).toEqual({ remaining: 8, per_tick: 1 });
    expect(
      stackHealthRegen({ remaining: 3, per_tick: 2 }, { remaining: 5, per_tick: 1 }),
    ).toEqual({ remaining: 8, per_tick: 2 });
    // A finished effect does not carry its (zero) remainder over
    expect(stackHealthRegen({ remaining: 0, per_tick: 9 }, { remaining: 5, per_tick: 1 })).toEqual({
      remaining: 5,
      per_tick: 1,
    });
  });
});

describe("eating berries", () => {
  it("takes one berry and mends the wound slowly over the following seconds", () => {
    const builder = woundedPlayerWithBerries(3, 50);
    eat(builder);
    const state = builder.exportState();
    expect(countItemsOfType(state.player_inventories[UID]!.slots, "berries")).toBe(2);
    expect(builder.drainInventoryLog()).toEqual([{ kind: "inventoryUpdated", uid: UID }]);
    const playerState = state.player_states[UID]!;
    // Eating itself heals nothing: the effect pays out per tick
    expect(playerState.health).toBe(50);
    expect(playerState.health_regen).toEqual({
      remaining: BERRIES_HEAL_AMOUNT,
      per_tick: BERRIES_HEAL_AMOUNT / HEAL_TICKS,
    });

    // Halfway through, half the healing has landed
    advance(builder, Math.floor(HEAL_TICKS / 2));
    expect(playerState.health).toBeCloseTo(
      50 + (BERRIES_HEAL_AMOUNT * Math.floor(HEAL_TICKS / 2)) / HEAL_TICKS,
      6,
    );
    expect(playerState.health_regen).toBeDefined();
    expect(isValidGameState(state)).toBe(true);

    // ...and by the end the whole amount, then the effect is gone
    advance(builder, HEAL_TICKS - Math.floor(HEAL_TICKS / 2));
    expect(playerState.health).toBeCloseTo(50 + BERRIES_HEAL_AMOUNT, 6);
    expect(playerState.health_regen).toBeUndefined();
    advance(builder, 5);
    expect(playerState.health).toBeCloseTo(50 + BERRIES_HEAL_AMOUNT, 6);
    expect(isValidGameState(state)).toBe(true);
  });

  it("never heals past the maximum and drops the effect once full", () => {
    const builder = woundedPlayerWithBerries(1, 0);
    const state = builder.exportState();
    const playerState = state.player_states[UID]!;
    playerState.health = playerState.max_health - 1;
    eat(builder);
    expect(playerState.health_regen).toBeDefined();
    advance(builder, HEAL_TICKS);
    expect(playerState.health).toBe(playerState.max_health);
    expect(playerState.health_regen).toBeUndefined();
  });

  it("a second berry tops the effect up instead of replacing it", () => {
    const builder = woundedPlayerWithBerries(2, 10);
    const state = builder.exportState();
    const playerState = state.player_states[UID]!;
    eat(builder);
    advance(builder, 3);
    const healedSoFar = playerState.health - 10;
    eat(builder);
    expect(countItemsOfType(state.player_inventories[UID]!.slots, "berries")).toBe(0);
    expect(playerState.health_regen!.remaining).toBeCloseTo(
      2 * BERRIES_HEAL_AMOUNT - healedSoFar,
      6,
    );
    expect(playerState.health_regen!.per_tick).toBeCloseTo(BERRIES_HEAL_AMOUNT / HEAL_TICKS, 9);
    advance(builder, 2 * HEAL_TICKS);
    expect(playerState.health).toBeCloseTo(10 + 2 * BERRIES_HEAL_AMOUNT, 6);
    expect(playerState.health_regen).toBeUndefined();
  });

  it("is refused at full health so the berry is kept", () => {
    const builder = woundedPlayerWithBerries(1, 0);
    const state = builder.exportState();
    state.player_states[UID]!.health = state.player_states[UID]!.max_health;
    eat(builder);
    expect(countItemsOfType(state.player_inventories[UID]!.slots, "berries")).toBe(1);
    expect(state.player_states[UID]!.health_regen).toBeUndefined();
    expect(builder.drainInventoryLog()).toEqual([]);
  });

  it("ignores slots holding anything but food, and empty slots", () => {
    const builder = woundedPlayerWithBerries(1, 20);
    const state = builder.exportState();
    giveInventoryItem(state, UID, "stone_block", 5, 1);
    eat(builder, 1);
    eat(builder, 2);
    expect(countItemsOfType(state.player_inventories[UID]!.slots, "stone_block")).toBe(5);
    expect(state.player_states[UID]!.health_regen).toBeUndefined();
    expect(builder.drainInventoryLog()).toEqual([]);
  });

  it("the dead cannot eat, and a respawn starts without any effect", () => {
    const builder = woundedPlayerWithBerries(2, 30);
    const state = builder.exportState();
    eat(builder);
    expect(state.player_states[UID]!.health_regen).toBeDefined();
    // Killed mid-mend: the regen stops with the body
    state.player_states[UID]!.health = 0;
    state.player_last_death[UID] = state.server_tick;
    advance(builder, 3);
    expect(state.player_states[UID]!.health).toBe(0);
    eat(builder);
    expect(countItemsOfType(state.player_inventories[UID]!.slots, "berries")).toBe(1);
    // Respawning replaces the player state, effect and all
    builder.spawnPlayerImmediate(UID);
    const respawned = builder.exportState().player_states[UID]!;
    expect(respawned.health_regen).toBeUndefined();
    expect(respawned.health).toBe(respawned.max_health);
  });

  it("rejects malformed requests", () => {
    const builder = woundedPlayerWithBerries(1, 20);
    expect(() =>
      builder.applyConsumeInventoryItem({
        type: "dropInventoryItem",
        uid: UID,
        slot: 0,
        timestamp: 0,
      } as never),
    ).toThrow(TypeError);
    expect(() =>
      builder.applyConsumeInventoryItem({
        type: "consumeInventoryItem",
        uid: "nope",
        slot: 0,
        timestamp: 0,
      }),
    ).toThrow(TypeError);
  });
});
