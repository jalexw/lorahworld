import { describe, expect, test } from "bun:test";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import { createEmptyEquipment } from "@lorahworld/common/Equipment";
import { nextEquipmentMenuAction } from "./equipment-menu-selection";

describe("nextEquipmentMenuAction", () => {
  test("a picked wearable clicked onto its slot is put on", () => {
    const hat = createInventoryItem("straw_hat", 1);
    expect(nextEquipmentMenuAction(3, hat, "head", createEmptyEquipment())).toEqual({
      kind: "equip",
      inventory_slot: 3,
    });
    // ...but not onto the wrong slot, and a block goes nowhere
    expect(nextEquipmentMenuAction(3, hat, "feet", createEmptyEquipment())).toBeNull();
    expect(
      nextEquipmentMenuAction(3, createInventoryItem("dirt_block", 1), "head", createEmptyEquipment()),
    ).toBeNull();
  });

  test("with nothing picked, a worn item is taken off and an empty slot does nothing", () => {
    const equipment = createEmptyEquipment();
    equipment.torso = createInventoryItem("cloth_shirt", 1);
    expect(nextEquipmentMenuAction(null, null, "torso", equipment)).toEqual({
      kind: "unequip",
      equipment_slot: "torso",
    });
    expect(nextEquipmentMenuAction(null, null, "head", equipment)).toBeNull();
    expect(nextEquipmentMenuAction(null, null, "head", undefined)).toBeNull();
  });
});
