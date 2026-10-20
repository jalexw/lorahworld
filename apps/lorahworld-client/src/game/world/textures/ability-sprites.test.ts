import { describe, expect, it } from "bun:test";
import { WEAPON_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { listSpellDefinitions, meleeStrikeIds } from "@lorahworld/common/Combat";
import { WEAPON_SPRITES } from "./weapon-sprites";
import { SPELL_ICON_SPRITES } from "./spell-sprites";
import { STRIKE_ICON_SPRITES } from "./strike-sprites";
import { expectIcon, pixelKey, publicAssetExists } from "./sprite-test-helpers";

describe("weapon, spell and strike sprites", () => {
  it("renders a 16×16 icon for every weapon and every strike", () => {
    for (const id of WEAPON_ITEM_TYPE_IDS) {
      expectIcon(WEAPON_SPRITES[id]());
    }
    for (const id of meleeStrikeIds) {
      expectIcon(STRIKE_ICON_SPRITES[id]());
    }
  });

  it("renders every spell icon that is not one of the hand-made staff spells", () => {
    const handMade = new Set(["fireball", "waterball", "wind_gust", "rock_blast", "healing_orb", "mend"]);
    for (const spell of listSpellDefinitions()) {
      const sprite = SPELL_ICON_SPRITES[spell.spell_id];
      if (handMade.has(spell.spell_id)) {
        expect(sprite).toBeUndefined();
        continue;
      }
      expect(sprite).toBeDefined();
      expect(spell.icon_path).toBe(`/spells/${spell.spell_id}.png`);
      expectIcon(sprite!());
    }
  });

  it("draws every spell its own icon", () => {
    const seen = new Map<string, string>();
    for (const [spell_id, render] of Object.entries(SPELL_ICON_SPRITES)) {
      const key = pixelKey(render!());
      expect([spell_id, seen.get(key)]).toEqual([spell_id, undefined]);
      seen.set(key, spell_id);
    }
  });

  it("has a rendered icon under public/ for every spell", () => {
    for (const spell of listSpellDefinitions()) {
      expect([spell.spell_id, publicAssetExists(spell.icon_path)]).toEqual([spell.spell_id, true]);
    }
  });
});
