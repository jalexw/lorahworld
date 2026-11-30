import { describe, expect, it } from "bun:test";
import { DYE_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { findDyeForItemType } from "@lorahworld/common/Dyes";
import { DYE_POUCH_MODEL_LOOKS, SHEARS_MODEL_LOOK, WOOL_MODEL_LOOK, buildDyePouchModelLook } from "./wool-palettes";

const HEX = /^#[0-9a-f]{6}$/;

describe("wool, shears and dye pouch model looks", () => {
  it("paints the wool and the shears from their icons' palettes", () => {
    for (const color of [...Object.values(WOOL_MODEL_LOOK), ...Object.values(SHEARS_MODEL_LOOK)]) {
      expect(color).toMatch(HEX);
    }
    expect(WOOL_MODEL_LOOK.fleece).toBe("#f1ede4");
  });

  it("fills every dye's pouch with its own colour, the linen and cord shared", () => {
    const first = buildDyePouchModelLook(DYE_ITEM_TYPE_IDS[0]);
    for (const item_type_id of DYE_ITEM_TYPE_IDS) {
      const look = DYE_POUCH_MODEL_LOOKS[item_type_id];
      expect(look.powder).toBe(findDyeForItemType(item_type_id)!.color);
      expect(look.linen).toBe(first.linen);
      expect(look.cord).toBe(first.cord);
      for (const color of Object.values(look)) {
        expect(color).toMatch(HEX);
      }
    }
    expect(() => buildDyePouchModelLook("wool" as never)).toThrow();
  });
});
