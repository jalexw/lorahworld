import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import { TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

/**
 * The weapons of war: a sword slashes harder and farther than a stick, a
 * battleaxe cleaves harder still but recovers slower. Each one's strikes
 * train its own tree (swordsmanship, axemanship), and it holds the
 * techniques that tree teaches (`ability_slots`; see `@/ItemAbilities`).
 * Their icons are rendered from the sprites in the client's
 * `weapon-sprites.ts` by `scripts/render-item-icons.ts`.
 */
export const WEAPON_ITEM_TYPE_IDS = ["iron_sword", "iron_battleaxe"] as const;

export type WeaponItemTypeId = (typeof WEAPON_ITEM_TYPE_IDS)[number];

/** How many swordsmanship techniques a sword holds at once. */
export const SWORD_ABILITY_SLOT_COUNT = 2 as const satisfies number;

/** How many axemanship techniques a battleaxe holds at once. */
export const BATTLEAXE_ABILITY_SLOT_COUNT = 2 as const satisfies number;

export const WEAPON_ITEM_TYPES: Record<WeaponItemTypeId, ItemTypeDefinition> = {
  iron_sword: {
    item_type_id: "iron_sword",
    display_name: "Iron Sword",
    description:
      "A straight double-edged blade of dark iron with a leather-wrapped grip. Slashes harder and farther than a stick, trains Swordsmanship, and can be taught two of its techniques — press R to switch between them.",
    icon_path: "/items/iron_sword.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "melee", strike_id: "sword_slash" },
    ability_slots: { tree_id: "swordsmanship", count: SWORD_ABILITY_SLOT_COUNT },
  },
  // A weapon, not a woodsman's tool: no mining speeds, so a click on a
  // tree swings at it rather than chopping it (the stone axe chops)
  iron_battleaxe: {
    item_type_id: "iron_battleaxe",
    display_name: "Iron Battleaxe",
    description:
      "A broad crescent-bladed head of dark iron on a long, leather-bound haft, swung with both hands. Cleaves harder than a sword slashes but recovers slower, trains Axemanship, and can be taught two of its techniques — press R to switch between them.",
    icon_path: "/items/iron_battleaxe.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "melee", strike_id: "cleave" },
    ability_slots: { tree_id: "axemanship", count: BATTLEAXE_ABILITY_SLOT_COUNT },
  },
};
