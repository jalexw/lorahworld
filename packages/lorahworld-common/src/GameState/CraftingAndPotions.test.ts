import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import giveInventoryItem from "@/tests/giveInventoryItem";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { isValidGameState } from "./is-valid-game-state";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { CraftItemRequest } from "@/SocketEvents/CraftItemRequest";
import { DefaultCharacterAppearance } from "@/player";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import type { BlockType } from "@/Blocks/BlockType";
import { setWorldBlock } from "@/Blocks/WorldBlockData";
import { countItemsOfType } from "@/Inventory/inventory-slots";
import { getCraftingRecipe } from "@/Crafting/recipe-registry";
import { POTIONS } from "@/Potions/potion-registry";
import { resolveAlchemyModifiers } from "@/Potions/alchemy-modifiers";
import { createMaxedSkillTreeProgress } from "@/SkillTrees/max-skill-trees";
import { getStatusEffectSecondsLeft } from "@/StatusEffects/status-effect-instances";
import { resolveCraftItem } from "./simulation/apply-craft-item";

const UID = "11111111-1111-4111-8111-111111111111";
const config = MockServerConfig;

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

/** A spawned player standing at the origin, pockets empty. */
function playerInWorld(): {
  builder: LorahworldServerGameStateBuilder;
  state: ILorahworldServerGameState;
} {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: LorahworldServerGameStateBuilder.defaultGameState("example"),
    config,
    logger,
  });
  builder.joinGame(joinRequestFor(UID));
  builder.spawnPlayerImmediate(UID);
  const state = builder.exportState();
  state.player_positions[UID]!.position = [0.5, 0, 0.5];
  builder.drainInventoryLog();
  builder.drainCombatLog();
  return { builder, state };
}

function placeStation(
  state: ILorahworldServerGameState,
  block_type: BlockType,
  cell: BlockCellPosition = [2, 0, 0],
): void {
  setWorldBlock(state.blocks, createWorldBlock(block_type, cell), config.chunk_size);
}

const craft = (recipe_id: CraftItemRequest["recipe_id"], count: number = 1): CraftItemRequest => ({
  type: "craftItem",
  uid: UID,
  recipe_id,
  count,
  timestamp: Date.now(),
});

function count(state: ILorahworldServerGameState, item: Parameters<typeof countItemsOfType>[1]) {
  return countItemsOfType(state.player_inventories[UID]!.slots, item);
}

describe("crafting in the world", () => {
  test("a workbench is made by hand from logs, anywhere", () => {
    const { builder, state } = playerInWorld();
    giveInventoryItem(state, UID, "birch_log", 6, 3);
    builder.applyCraftItem(craft("workbench"));
    expect(count(state, "workbench")).toBe(1);
    expect(count(state, "birch_log")).toBe(2);
    expect(builder.drainInventoryLog()).toEqual([{ kind: "inventoryUpdated", uid: UID }]);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a workbench recipe needs a workbench within reach", () => {
    const { builder, state } = playerInWorld();
    giveInventoryItem(state, UID, "tree_stick", 2, 0);
    giveInventoryItem(state, UID, "stones", 3, 1);
    builder.applyCraftItem(craft("stone_axe"));
    expect(count(state, "stone_axe")).toBe(0);
    expect(builder.drainInventoryLog()).toEqual([]);

    placeStation(state, "WORKBENCH", [20, 0, 0]); // across the field
    builder.applyCraftItem(craft("stone_axe"));
    expect(count(state, "stone_axe")).toBe(0);

    placeStation(state, "WORKBENCH");
    builder.applyCraftItem(craft("stone_axe"));
    expect(count(state, "stone_axe")).toBe(1);
    expect(count(state, "stones")).toBe(0);
  });

  test("glass flasks are blown over a campfire", () => {
    const { builder, state } = playerInWorld();
    placeStation(state, "CAMPFIRE", [1, 0, 1]);
    giveInventoryItem(state, UID, "sand_block", 5, 0);
    builder.applyCraftItem(craft("glass_flasks", 4));
    const recipe = getCraftingRecipe("glass_flasks");
    expect(count(state, "glass_flask")).toBe(2 * recipe.output.quantity);
    expect(count(state, "sand_block")).toBe(1);
  });

  test("brewing trains alchemy per potion, and an alchemist may fill an extra flask", () => {
    const { builder, state } = playerInWorld();
    placeStation(state, "ALCHEMY_TABLE");
    giveInventoryItem(state, UID, "glass_flask", 3, 0);
    giveInventoryItem(state, UID, "berries", 6, 1);
    giveInventoryItem(state, UID, "poppy", 3, 2);
    builder.applyCraftItem(craft("healing_potion", 2));
    expect(count(state, "healing_potion")).toBe(2);
    const experience = getCraftingRecipe("healing_potion").training!.experience;
    expect(state.player_skills[UID]?.alchemy?.experience).toBe(2 * experience);
    expect(builder.drainCombatLog()).toContainEqual({ kind: "skillsUpdated", uid: UID });

    // A master alchemist with luck on their side fills two flasks
    state.player_skills[UID] = { alchemy: createMaxedSkillTreeProgress("alchemy") };
    expect(resolveAlchemyModifiers(state.player_skills[UID]).extra_potion_chance).toBeGreaterThan(0);
    const result = resolveCraftItem(
      {
        state,
        config,
        logger,
        livingPlayers: [UID],
        log: () => {},
        logCombat: () => {},
        random: () => 0,
      },
      craft("healing_potion"),
    );
    expect(result?.extra).toBe(1);
    expect(count(state, "healing_potion")).toBe(4);
  });

  test("the dead craft nothing", () => {
    const { builder, state } = playerInWorld();
    giveInventoryItem(state, UID, "wood_block", 4, 0);
    state.player_states[UID]!.health = 0;
    builder.applyCraftItem(craft("workbench"));
    expect(count(state, "workbench")).toBe(0);
  });
});

describe("drinking potions in the world", () => {
  function drink(builder: LorahworldServerGameStateBuilder, slot: number = 0): void {
    builder.applyConsumeInventoryItem({
      type: "consumeInventoryItem",
      uid: UID,
      slot,
      timestamp: Date.now(),
    });
  }

  test("a buff potion lays its effect on the drinker", () => {
    const { builder, state } = playerInWorld();
    giveInventoryItem(state, UID, "swiftness_potion", 2, 0);
    drink(builder);
    expect(count(state, "swiftness_potion")).toBe(1);
    const haste = state.player_states[UID]!.status_effects?.find(
      (effect) => effect.effect_id === "haste",
    );
    expect(haste?.magnitude).toBe(POTIONS.swiftness.effects[0]!.magnitude);
    expect(getStatusEffectSecondsLeft(haste!, state.server_tick, config.tickrate)).toBeCloseTo(
      POTIONS.swiftness.effects[0]!.duration_seconds,
      0,
    );
    expect(isValidGameState(state)).toBeTrue();
  });

  test("a healing potion mends over a moment, and is kept at full health", () => {
    const { builder, state } = playerInWorld();
    giveInventoryItem(state, UID, "healing_potion", 2, 0);
    drink(builder);
    expect(count(state, "healing_potion")).toBe(2); // full health: kept
    state.player_states[UID]!.health = 30;
    drink(builder);
    expect(count(state, "healing_potion")).toBe(1);
    expect(state.player_states[UID]!.health_regen?.remaining).toBe(POTIONS.healing.heal!.amount);
  });

  test("a mana potion restores mana at once, capped", () => {
    const { builder, state } = playerInWorld();
    giveInventoryItem(state, UID, "mana_potion", 3, 0);
    const player = state.player_states[UID]!;
    drink(builder);
    expect(count(state, "mana_potion")).toBe(3); // full mana: kept
    player.mana = 10;
    drink(builder);
    expect(player.mana).toBe(10 + POTIONS.mana.restore_mana!);
    player.mana = player.max_mana - 1;
    drink(builder);
    expect(player.mana).toBe(player.max_mana);
  });

  test("an alchemist's potions last longer", () => {
    const { builder, state } = playerInWorld();
    state.player_skills[UID] = { alchemy: createMaxedSkillTreeProgress("alchemy") };
    giveInventoryItem(state, UID, "water_breathing_potion", 1, 0);
    drink(builder);
    const breathing = state.player_states[UID]!.status_effects?.find(
      (effect) => effect.effect_id === "water_breathing",
    );
    const seconds = getStatusEffectSecondsLeft(breathing!, state.server_tick, config.tickrate);
    const modifiers = resolveAlchemyModifiers(state.player_skills[UID]);
    expect(seconds).toBeCloseTo(
      POTIONS.water_breathing.effects[0]!.duration_seconds * modifiers.duration_multiplier,
      0,
    );
  });
});
