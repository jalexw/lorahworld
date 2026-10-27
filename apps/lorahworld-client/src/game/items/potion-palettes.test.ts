import { describe, expect, it } from "bun:test";
import { listPotionDefinitions } from "@lorahworld/common/Potions";
import { POTION_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { FLASK_ITEM_TYPE_IDS, FLASK_MODEL_LOOKS, buildFlaskModelLook } from "./potion-palettes";

const HEX = /^#[0-9a-f]{6}$/;

describe("flask model looks", () => {
  it("covers the glass flask and every potion", () => {
    expect([...FLASK_ITEM_TYPE_IDS].sort() as string[]).toEqual(
      ["glass_flask", ...POTION_ITEM_TYPE_IDS].sort(),
    );
    for (const item_type_id of FLASK_ITEM_TYPE_IDS) {
      const look = FLASK_MODEL_LOOKS[item_type_id];
      for (const color of [look.glass, look.glass_edge, look.cork, look.cork_shade]) {
        expect(color).toMatch(HEX);
      }
    }
  });

  it("fills each potion with its own colours, and leaves the glass flask empty", () => {
    expect(buildFlaskModelLook("glass_flask").liquid).toBeNull();
    for (const potion of listPotionDefinitions()) {
      const look = FLASK_MODEL_LOOKS[potion.item_type_id as (typeof POTION_ITEM_TYPE_IDS)[number]];
      expect(look.liquid).toEqual({
        color: potion.colors.mid,
        glow: potion.colors.light,
        shade: potion.colors.dark,
      });
    }
  });

  it("shares the glass and the cork between every flask", () => {
    const empty = buildFlaskModelLook("glass_flask");
    const healing = buildFlaskModelLook("healing_potion");
    expect(healing.glass).toBe(empty.glass);
    expect(healing.cork).toBe(empty.cork);
  });
});
