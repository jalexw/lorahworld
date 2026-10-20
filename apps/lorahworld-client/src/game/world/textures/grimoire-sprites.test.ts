import { describe, expect, it } from "bun:test";
import {
  GRIMOIRE_ITEM_TYPE_IDS,
  getItemTypeDefinition,
} from "@lorahworld/common/Inventory";
import {
  GRIMOIRE_BOOK,
  GRIMOIRE_EMBLEMS,
  GRIMOIRE_ICON_RECIPES,
  GRIMOIRE_SPRITES,
  composeGrimoireIcon,
  grimoireEmblems,
  renderGrimoireEmblem,
} from "./grimoire-sprites";
import { getGrimoireEmblemTexture } from "./grimoire-emblem-texture";
import { expectIcon, pixelKey, publicAssetExists } from "./sprite-test-helpers";

describe("grimoire sprites", () => {
  it("draws the shared book at icon size and every emblem 7×7", () => {
    expect(GRIMOIRE_BOOK).toHaveLength(16);
    for (const row of GRIMOIRE_BOOK) expect(row).toHaveLength(16);
    for (const emblem of grimoireEmblems) {
      expect(GRIMOIRE_EMBLEMS[emblem]).toHaveLength(7);
      for (const row of GRIMOIRE_EMBLEMS[emblem]) expect(row).toHaveLength(7);
    }
  });

  it("renders a 16×16 icon for every grimoire, every palette key resolving", () => {
    for (const id of GRIMOIRE_ITEM_TYPE_IDS) {
      expectIcon(GRIMOIRE_SPRITES[id](), 150);
      const keys = new Set(composeGrimoireIcon(GRIMOIRE_ICON_RECIPES[id]).join("").replaceAll(".", ""));
      for (const key of keys) {
        expect([id, key, key in GRIMOIRE_ICON_RECIPES[id].palette]).toEqual([id, key, true]);
      }
    }
  });

  it("stamps each book's own emblem on its cover", () => {
    const rows = composeGrimoireIcon(GRIMOIRE_ICON_RECIPES.grimoire_judradjim);
    // The bolt's top runs across the cover where the plain book is leather
    expect(GRIMOIRE_BOOK[3]![8]).toBe("b");
    expect(rows[3]![8]).toBe("e");
    const emblems = new Set(GRIMOIRE_ITEM_TYPE_IDS.map((id) => GRIMOIRE_ICON_RECIPES[id].emblem));
    expect(emblems.size).toBe(GRIMOIRE_ITEM_TYPE_IDS.length);
  });

  it("gives every grimoire a look of its own", () => {
    const keys = new Set(GRIMOIRE_ITEM_TYPE_IDS.map((id) => pixelKey(GRIMOIRE_SPRITES[id]())));
    expect(keys.size).toBe(GRIMOIRE_ITEM_TYPE_IDS.length);
  });

  it("has a rendered icon under public/ at every grimoire's icon path", () => {
    for (const id of GRIMOIRE_ITEM_TYPE_IDS) {
      const { icon_path } = getItemTypeDefinition(id);
      expect(icon_path).toBe(`/items/${id}.png`);
      expect([id, publicAssetExists(icon_path)]).toEqual([id, true]);
    }
  });

  it("renders each book's emblem alone for its held model's covers, one texture per book", () => {
    for (const id of GRIMOIRE_ITEM_TYPE_IDS) {
      const emblem = renderGrimoireEmblem(id);
      expect([emblem.width, emblem.height]).toEqual([7, 7]);
      // Transparent round the emblem's shape, so the cover shows through
      const alphas = Array.from(emblem.data.filter((_, i) => i % 4 === 3));
      expect(alphas).toContain(0);
      expect(alphas).toContain(255);
      const texture = getGrimoireEmblemTexture(id);
      expect(texture.image.width).toBe(7);
      expect(getGrimoireEmblemTexture(id)).toBe(texture);
    }
  });
});
