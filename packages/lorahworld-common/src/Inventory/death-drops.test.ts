import { describe, expect, test } from "bun:test";
import { isEquipmentItemType } from "./equipment";
import { selectInventorySlotsDroppedOnDeath } from "./death-drops";
import { createEmptyInventorySlots } from "./inventory-slots";
import { createInventoryItem } from "./createInventoryItem";
import { itemTypeIds } from "./ItemTypeId";
import { getItemTypeDefinition } from "./item-type-registry";

describe("isEquipmentItemType", () => {
  test("weapons, tools and spell foci are equipment", () => {
    expect(isEquipmentItemType("tree_stick")).toBeTrue();
    expect(isEquipmentItemType("stone_axe")).toBeTrue();
    expect(isEquipmentItemType("fire_staff")).toBeTrue();
    expect(isEquipmentItemType("healing_staff")).toBeTrue();
  });

  test("blocks, decorations and food are resources", () => {
    expect(isEquipmentItemType("dirt_block")).toBeFalse();
    expect(isEquipmentItemType("berries")).toBeFalse();
    expect(isEquipmentItemType("tall_grass")).toBeFalse();
  });

  test("every registered item is classified by its use action alone", () => {
    for (const item_type_id of itemTypeIds) {
      const kind = getItemTypeDefinition(item_type_id).use_action?.kind;
      expect(isEquipmentItemType(item_type_id)).toBe(
        kind === "melee" ||
          kind === "spell" ||
          kind === "bow" ||
          kind === "equip" ||
          kind === "till" ||
          kind === "shear" ||
          kind === "fish",
      );
    }
  });
});

describe("selectInventorySlotsDroppedOnDeath", () => {
  function slotsWithGearAndResources() {
    const slots = createEmptyInventorySlots();
    slots[0] = createInventoryItem("stone_axe", 1, 1);
    slots[1] = createInventoryItem("dirt_block", 1, 12);
    slots[4] = createInventoryItem("fire_staff", 1, 1);
    slots[13] = createInventoryItem("berries", 1, 3);
    return slots;
  }

  test("keep_all drops nothing", () => {
    expect(
      selectInventorySlotsDroppedOnDeath(slotsWithGearAndResources(), "keep_all"),
    ).toEqual([]);
  });

  test("drop_all drops every occupied slot, in slot order", () => {
    expect(
      selectInventorySlotsDroppedOnDeath(slotsWithGearAndResources(), "drop_all"),
    ).toEqual([0, 1, 4, 13]);
  });

  test("keep_equipment drops the resources and keeps the gear", () => {
    expect(
      selectInventorySlotsDroppedOnDeath(
        slotsWithGearAndResources(),
        "keep_equipment",
      ),
    ).toEqual([1, 13]);
  });

  test("empty pockets drop nothing under any rule", () => {
    const empty = createEmptyInventorySlots();
    expect(selectInventorySlotsDroppedOnDeath(empty, "drop_all")).toEqual([]);
    expect(selectInventorySlotsDroppedOnDeath(empty, "keep_equipment")).toEqual([]);
  });
});
