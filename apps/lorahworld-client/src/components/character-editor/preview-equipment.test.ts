import { describe, expect, test } from "bun:test";
import { resolveOutfitColors } from "@lorahworld/common/Equipment";
import {
  createDefaultPreviewEquipmentSelection,
  getPreviewDefaultDye,
  resolvePreviewEquipment,
} from "./preview-equipment";

const appearance = { shirtColor: "#111111", pantsColor: "#222222", shoeColor: "#333333" };

describe("character editor try-on", () => {
  test("opens on the starter outfit dyed the appearance's defaults", () => {
    const loadout = resolvePreviewEquipment(appearance, createDefaultPreviewEquipmentSelection());
    expect(loadout.head).toBeNull();
    expect(resolveOutfitColors(loadout)).toEqual({
      shirt: "#111111",
      pants: "#222222",
      shoes: "#333333",
    });
  });

  test("a chosen dye sticks, a null dye follows the default colour", () => {
    const selection = {
      ...createDefaultPreviewEquipmentSelection(),
      torso: { item_type_id: "cloth_shirt" as const, color: "#abcdef" },
    };
    expect(resolvePreviewEquipment(appearance, selection).torso?.color).toBe("#abcdef");
    expect(
      resolvePreviewEquipment({ ...appearance, shirtColor: "#eeeeee" }, createDefaultPreviewEquipmentSelection())
        .torso?.color,
    ).toBe("#eeeeee");
    expect(getPreviewDefaultDye(appearance, "head", "wizard_hat")).toBe("#2c1747");
  });

  test("an item in the wrong slot, or a non-wearable, leaves the slot bare", () => {
    const selection = {
      ...createDefaultPreviewEquipmentSelection(),
      head: { item_type_id: "cloth_shirt" as const, color: null },
      feet: { item_type_id: "dirt_block" as const, color: null },
    };
    const loadout = resolvePreviewEquipment(appearance, selection);
    expect(loadout.head).toBeNull();
    expect(loadout.feet).toBeNull();
  });
});
