import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import { TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

/**
 * The bladed weapons: a sword slashes harder and farther than a stick, its
 * strikes train the swordsmanship tree, and it holds the techniques that
 * tree teaches (`ability_slots`; see `@/ItemAbilities`). Its icon is
 * rendered from the sprite in the client's `weapon-sprites.ts` by
 * `scripts/render-item-icons.ts`.
 */
export const WEAPON_ITEM_TYPE_IDS = ["iron_sword"] as const;

export type WeaponItemTypeId = (typeof WEAPON_ITEM_TYPE_IDS)[number];

/** How many swordsmanship techniques a sword holds at once. */
export const SWORD_ABILITY_SLOT_COUNT = 2 as const satisfies number;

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
};
