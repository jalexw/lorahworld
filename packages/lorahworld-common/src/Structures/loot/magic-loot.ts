// magic-loot.ts
//
// The magical finds the loot tables pick one of: any grimoire (the books
// advanced spells are learned from — see `@/SkillTrees`), any wand.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { GRIMOIRE_ITEM_TYPE_IDS } from "@/Inventory/grimoire-item-types";
import { WAND_ITEM_TYPE_IDS } from "@/Inventory/wand-item-types";

export const GRIMOIRE_LOOT_PICK_ITEMS: readonly ItemTypeId[] = GRIMOIRE_ITEM_TYPE_IDS;

export const WAND_LOOT_PICK_ITEMS: readonly ItemTypeId[] = WAND_ITEM_TYPE_IDS;
