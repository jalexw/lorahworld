import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import createDefaultGameState from "./createDefaultGameState";
import type { ILorahworldServerGameState } from "./game-state-schema";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { DefaultCharacterAppearance } from "@/player";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import { damagePlayer } from "./simulation/apply-damage";

const UID = "22222222-2222-2222-2222-222222222222";

/** A world with one living player at full health. */
function worldWithPlayer(): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState("example"),
    config: MockServerConfig,
    logger,
  });
  builder.joinGame({
    type: "join",
    uid: UID,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: UID,
      name: "armoured",
      appearance: DefaultCharacterAppearance,
    },
  });
  builder.spawnPlayerImmediate(UID);
  return builder.exportState();
}

/** How much health one hit of 10 takes off a player wearing `pieces`. */
function damageTaken(pieces: readonly ("iron_helmet" | "iron_cuirass" | "iron_greaves" | "iron_boots")[]): number {
  const state = worldWithPlayer();
  const equipment = state.player_equipment[UID]!;
  for (const item_type_id of pieces) {
    const item = createInventoryItem(item_type_id, 1);
    const slot = item_type_id === "iron_helmet" ? "head" : item_type_id === "iron_cuirass" ? "torso" : item_type_id === "iron_greaves" ? "legs" : "feet";
    equipment[slot] = item;
  }
  const before: number = state.player_states[UID]!.health;
  damagePlayer({ state, log: () => {} }, UID, 10, { kind: "mob", mob_id: crypto.randomUUID() });
  return before - state.player_states[UID]!.health;
}

describe("armour in combat", () => {
  test("worn armour softens a hit, and more of it softens it more", () => {
    const bare: number = damageTaken([]);
    const cuirass: number = damageTaken(["iron_cuirass"]);
    const full: number = damageTaken(["iron_helmet", "iron_cuirass", "iron_greaves", "iron_boots"]);
    expect(bare).toBeGreaterThan(0);
    expect(cuirass).toBeLessThan(bare);
    expect(full).toBeLessThan(cuirass);
    // A full set (+8 Defense on the base 10) takes a little over half the hit
    expect(full).toBeCloseTo(bare / 1.8, 5);
  });
});
