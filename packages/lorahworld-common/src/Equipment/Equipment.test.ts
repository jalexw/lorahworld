import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { createEmptyInventorySlots } from "@/Inventory/inventory-slots";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import { listItemTypeDefinitions } from "@/Inventory/item-type-registry";
import { isEquipmentItemType } from "@/Inventory/equipment";
import { DefaultCharacterAppearance } from "@/player/DefaultCharacterAppearance";
import { getMobEquipmentLoadout, MOB_TYPES } from "@/Combat/MobType";
import { equipmentSlotIds, EQUIPMENT_SLOTS } from "./EquipmentSlotId";
import { createEmptyEquipment, createEquipmentStateSchema } from "./EquipmentState";
import { equipFromInventorySlot, unequipToInventory } from "./equipment-ops";
import { createStarterEquipment, createStarterLoadout } from "./starter-outfit";
import { resolveOutfitColors } from "./outfit-colors";
import { getWornItemColor, listWearableItemTypes } from "./wearables";

describe("equipment slots and wearables", () => {
  test("every slot has a definition and every wearable names a known slot", () => {
    for (const slot of equipmentSlotIds) {
      expect(EQUIPMENT_SLOTS[slot].slot_id).toBe(slot);
    }
    const wearables = listWearableItemTypes();
    expect(wearables.length).toBeGreaterThan(0);
    for (const item of wearables) {
      expect(equipmentSlotIds as readonly string[]).toContain(item.wearable?.slot ?? "");
      // Clothes take a whole slot, are put on by the equip action, and count as gear
      expect(item.max_stack_size).toBe(1);
      expect(item.use_action?.kind).toBe("equip");
      expect(isEquipmentItemType(item.item_type_id)).toBeTrue();
    }
    expect(listWearableItemTypes("head").every((i) => i.wearable?.slot === "head")).toBeTrue();
    // ...and nothing without a wearable definition claims to be worn
    for (const item of listItemTypeDefinitions()) {
      if (item.use_action?.kind === "equip") {
        expect(item.wearable).toBeDefined();
      }
    }
  });

  test("a dyed tintable item is drawn in its dye, anything else in its default colour", () => {
    expect(getWornItemColor({ item_type_id: "cloth_shirt", color: "#123456" })).toBe("#123456");
    expect(getWornItemColor({ item_type_id: "cloth_shirt" })).toBe("#ef4444");
    expect(getWornItemColor({ item_type_id: "leather_tunic", color: "#123456" })).toBe("#6b4a26");
    expect(() => getWornItemColor({ item_type_id: "dirt_block" })).toThrow();
  });
});

describe("starter outfit", () => {
  test("is the cloth set dyed the appearance's default colours, bare-headed", () => {
    const loadout = createStarterLoadout({
      shirtColor: "#111111",
      pantsColor: "#222222",
      shoeColor: "#333333",
    });
    expect(loadout.head).toBeNull();
    expect(loadout.torso).toEqual({ item_type_id: "cloth_shirt", color: "#111111" });
    expect(loadout.legs).toEqual({ item_type_id: "cloth_pants", color: "#222222" });
    expect(loadout.feet).toEqual({ item_type_id: "cloth_shoes", color: "#333333" });
    expect(resolveOutfitColors(loadout)).toEqual({
      shirt: "#111111",
      pants: "#222222",
      shoes: "#333333",
    });
    // No appearance: the default appearance's colours
    expect(createStarterLoadout(null).torso?.color).toBe(DefaultCharacterAppearance.shirtColor);
  });

  test("as equipment it is real item stacks that pass the state schema", () => {
    let n = 0;
    const equipment = createStarterEquipment(
      DefaultCharacterAppearance,
      1234,
      () => `00000000-0000-4000-8000-00000000000${++n}`,
    );
    expect(equipment.head).toBeNull();
    expect(equipment.torso?.item_id).toBe("00000000-0000-4000-8000-000000000001");
    expect(equipment.torso?.created_at).toBe(1234);
    expect(equipment.torso?.quantity).toBe(1);
    expect(equipment.feet?.color).toBe(DefaultCharacterAppearance.shoeColor);
    expect(createEquipmentStateSchema(z).safeParse(equipment).success).toBeTrue();
    expect(createEquipmentStateSchema(z).safeParse({ head: null }).success).toBeFalse();
  });

  test("a bare loadout paints nothing", () => {
    expect(resolveOutfitColors({ head: null, torso: null, legs: null, feet: null })).toEqual({
      shirt: null,
      pants: null,
      shoes: null,
    });
  });
});

describe("equipping and unequipping", () => {
  test("wearing an item swaps it with whatever was worn in its slot", () => {
    const slots = createEmptyInventorySlots();
    const hat = createInventoryItem("straw_hat", 1);
    slots[2] = hat;
    const equipment = createStarterEquipment(DefaultCharacterAppearance, 1);

    const wornHat = equipFromInventorySlot(slots, equipment, 2);
    expect(wornHat).not.toBeNull();
    expect(wornHat?.equipment.head).toBe(hat);
    expect(wornHat?.slots[2]).toBeNull(); // nothing was worn on the head
    expect(slots[2]).toBe(hat); // inputs untouched

    const tunic = createInventoryItem("leather_tunic", 1);
    const withTunic = [...wornHat!.slots];
    withTunic[0] = tunic;
    const swapped = equipFromInventorySlot(withTunic, wornHat!.equipment, 0);
    expect(swapped?.equipment.torso).toBe(tunic);
    expect(swapped?.slots[0]).toBe(equipment.torso); // the shirt comes off into the freed slot
  });

  test("refuses empty slots, non-wearables and bad indices", () => {
    const slots = createEmptyInventorySlots();
    slots[1] = createInventoryItem("dirt_block", 1, 5);
    const equipment = createEmptyEquipment();
    expect(equipFromInventorySlot(slots, equipment, 0)).toBeNull();
    expect(equipFromInventorySlot(slots, equipment, 1)).toBeNull();
    expect(equipFromInventorySlot(slots, equipment, 999)).toBeNull();
  });

  test("taking an item off puts it in the first free slot, or the asked-for one", () => {
    const equipment = createStarterEquipment(DefaultCharacterAppearance, 1);
    const slots = createEmptyInventorySlots();
    slots[0] = createInventoryItem("tree_stick", 1);

    const first = unequipToInventory(slots, equipment, "torso");
    expect(first?.slots[1]).toBe(equipment.torso);
    expect(first?.equipment.torso).toBeNull();

    const chosen = unequipToInventory(slots, equipment, "legs", 7);
    expect(chosen?.slots[7]).toBe(equipment.legs);
    // An occupied target, an empty slot, or a full inventory refuse
    expect(unequipToInventory(slots, equipment, "feet", 0)).toBeNull();
    expect(unequipToInventory(slots, equipment, "head")).toBeNull();
    const full = slots.map(() => createInventoryItem("dirt_block", 1));
    expect(unequipToInventory(full, equipment, "torso")).toBeNull();
  });
});

describe("mob equipment", () => {
  test("rig-wearing mobs dress through the same loadouts", () => {
    expect(getMobEquipmentLoadout(MOB_TYPES.slime)).toBeNull();
    const wizard = getMobEquipmentLoadout(MOB_TYPES.evil_wizard);
    expect(wizard?.head?.item_type_id).toBe("wizard_hat");
    expect(wizard?.torso?.item_type_id).toBe("wizard_robe");
    const goblin = getMobEquipmentLoadout(MOB_TYPES.goblin);
    expect(goblin?.torso?.item_type_id).toBe("leather_tunic");
    expect(goblin?.feet).toBeNull();
  });
});
