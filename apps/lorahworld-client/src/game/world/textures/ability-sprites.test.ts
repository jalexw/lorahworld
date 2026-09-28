import { describe, expect, it } from "bun:test";
import { WEAPON_ITEM_TYPE_IDS } from "@lorahworld/common/Inventory";
import { listSpellDefinitions, meleeStrikeIds } from "@lorahworld/common/Combat";
import type { IPixelImage } from "./pixel-textures";
import { WEAPON_SPRITES } from "./weapon-sprites";
import { SPELL_ICON_SPRITES } from "./spell-sprites";
import { STRIKE_ICON_SPRITES } from "./strike-sprites";

function expectIcon(image: IPixelImage): void {
  expect(image.width).toBe(16);
  expect(image.height).toBe(16);
  let opaque = 0;
  for (let i = 3; i < image.data.length; i += 4) {
    if (image.data[i] === 255) opaque++;
  }
  expect(opaque).toBeGreaterThan(15);
}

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
});
