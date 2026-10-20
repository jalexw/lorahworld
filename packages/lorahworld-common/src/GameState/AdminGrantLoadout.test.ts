import { describe, expect, it } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { DefaultCharacterAppearance } from "@/player";
import { createMaxedSkillTreeProgress, skillTreeIds } from "@/SkillTrees";
import { createAbilityWeaponKit, listAbilityWeaponItemTypeIds } from "@/ItemAbilities";
import {
  BULK_ITEM_MAX_STACK_SIZE,
  HOTBAR_SLOT_COUNT,
  INVENTORY_CAPACITY,
} from "@/Inventory";
import { isAdminPlayerCommand } from "./admin-player-commands";
import type {
  IGrantLoadoutCommand,
  TAdminPlayerCommandResult,
} from "./admin-player-commands";

const UID = "11111111-1111-4111-8111-111111111111";
const STRANGER_UID = "22222222-2222-4222-8222-222222222222";
const REQUEST_ID = "req-loadout";

const LOADOUT: IGrantLoadoutCommand = {
  type: "grantLoadout",
  request_id: REQUEST_ID,
  uid: UID,
};

function joined(opts?: { spawned?: boolean }): LorahworldServerGameStateBuilder {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: LorahworldServerGameStateBuilder.defaultGameState("example"),
    config: MockServerConfig,
    logger,
  });
  const join: WorldJoinRequest = {
    type: "join",
    uid: UID,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: UID,
      name: "demigod",
      appearance: DefaultCharacterAppearance,
    },
  };
  builder.joinGame(join);
  if (opts?.spawned) {
    builder.spawnPlayerImmediate(UID);
  }
  builder.drainCombatLog();
  builder.drainInventoryLog();
  return builder;
}

/** Fill `slots` inventory slots with full stacks of dirt. */
function fillSlots(builder: LorahworldServerGameStateBuilder, slots: number): void {
  builder.applyGiveItem({
    type: "giveItem",
    request_id: "fill",
    uid: UID,
    item_type_id: "dirt_block",
    quantity: slots * BULK_ITEM_MAX_STACK_SIZE,
  });
  builder.drainAdminPlayerCommandResults();
  builder.drainInventoryLog();
}

function only(
  results: readonly TAdminPlayerCommandResult[],
): TAdminPlayerCommandResult {
  expect(results).toHaveLength(1);
  return results[0]!;
}

describe("applyGrantLoadout", () => {
  it("is an admin player command", () => {
    expect(isAdminPlayerCommand(LOADOUT)).toBeTrue();
  });

  it("maxes every skill tree and tells the player", () => {
    const builder = joined();
    builder.applyGrantLoadout(LOADOUT);
    const result = only(builder.drainAdminPlayerCommandResults());
    expect(result).toMatchObject({
      ok: true,
      type: "grantLoadout",
      uid: UID,
      skill_trees: [...skillTreeIds],
    });
    const skills = builder.exportState().player_skills[UID];
    for (const tree_id of skillTreeIds) {
      expect(skills?.[tree_id]).toEqual(createMaxedSkillTreeProgress(tree_id));
    }
    expect(builder.drainCombatLog()).toContainEqual({
      kind: "skillsUpdated",
      uid: UID,
    });
  });

  it("raises a living player's maximum health with the stamina tree", () => {
    const builder = joined({ spawned: true });
    const before = builder.exportState().player_states[UID]!.max_health;
    builder.applyGrantLoadout(LOADOUT);
    const after = builder.exportState().player_states[UID]!;
    expect(after.max_health).toBeGreaterThan(before);
    // A player at full health stays full
    expect(after.health).toBe(after.max_health);
  });

  it("puts one of each ability weapon, abilities bound, into the hotbar", () => {
    const builder = joined();
    builder.applyGrantLoadout(LOADOUT);
    const kit = createAbilityWeaponKit();
    expect(only(builder.drainAdminPlayerCommandResults())).toMatchObject({
      ok: true,
      weapons: kit.map(({ item_type_id, abilities }, index) => ({
        item_type_id,
        inventory_slot: index,
        abilities: [...abilities],
      })),
      not_given: [],
    });
    const slots = builder.exportState().player_inventories[UID]!.slots;
    kit.forEach(({ item_type_id, abilities }, index) => {
      expect(slots[index]).toMatchObject({
        item_type_id,
        quantity: 1,
        abilities: [...abilities],
      });
    });
    expect(builder.drainInventoryLog()).toEqual([
      { kind: "inventoryUpdated", uid: UID },
    ]);
  });

  it("gives another set on a second run", () => {
    const builder = joined();
    builder.applyGrantLoadout(LOADOUT);
    builder.applyGrantLoadout(LOADOUT);
    const [, second] = builder.drainAdminPlayerCommandResults();
    const count = listAbilityWeaponItemTypeIds().length;
    expect(second).toMatchObject({ ok: true, not_given: [] });
    expect(
      second?.ok && second.type === "grantLoadout"
        ? second.weapons.map((weapon) => weapon.inventory_slot)
        : [],
    ).toEqual(Array.from({ length: count }, (_, index) => count + index));
  });

  it("spills into the backpack once the hotbar is full", () => {
    const builder = joined();
    fillSlots(builder, HOTBAR_SLOT_COUNT - 2);
    builder.applyGrantLoadout(LOADOUT);
    const result = only(builder.drainAdminPlayerCommandResults());
    expect(
      result.ok && result.type === "grantLoadout"
        ? result.weapons.map((weapon) => weapon.inventory_slot)
        : [],
    ).toEqual(
      Array.from({ length: listAbilityWeaponItemTypeIds().length }, (_, index) => 8 + index),
    );
  });

  it("still maxes the trees when the inventory is full, reporting the weapons", () => {
    const builder = joined();
    fillSlots(builder, INVENTORY_CAPACITY);
    builder.applyGrantLoadout(LOADOUT);
    expect(only(builder.drainAdminPlayerCommandResults())).toMatchObject({
      ok: true,
      weapons: [],
      not_given: [...listAbilityWeaponItemTypeIds()],
    });
    expect(builder.exportState().player_skills[UID]?.archery).toEqual(
      createMaxedSkillTreeProgress("archery"),
    );
    // Nothing in the inventory changed
    expect(builder.drainInventoryLog()).toEqual([]);
  });

  it("refuses a player who is not in the world", () => {
    const builder = joined();
    builder.applyGrantLoadout({ ...LOADOUT, uid: STRANGER_UID });
    expect(only(builder.drainAdminPlayerCommandResults())).toEqual({
      request_id: REQUEST_ID,
      ok: false,
      code: "not_in_world",
    });
    expect(builder.exportState().player_skills[STRANGER_UID]).toBeUndefined();
  });

  it("rejects a malformed command", () => {
    const builder = joined();
    expect(() => builder.applyGrantLoadout({ ...LOADOUT, uid: "not-a-uid" })).toThrow();
  });
});
