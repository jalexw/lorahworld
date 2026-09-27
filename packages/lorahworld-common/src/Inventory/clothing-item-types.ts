import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import { TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

/**
 * The clothes: wearable item types (see `@/Equipment`). Each names the
 * equipment slot it is worn in and whether it takes a dye — the cloth
 * pieces do, and are what a character is granted on their first join, dyed
 * their appearance's default colours. Like tools, a piece of clothing
 * takes a whole slot. Icons are rendered from the sprites in the client's
 * `clothing-sprites.ts` by `scripts/render-item-icons.ts`, drawn in light
 * greys so the hotbar can tint them the item's dye.
 */
export const CLOTHING_ITEM_TYPE_IDS = [
  "cloth_shirt",
  "cloth_pants",
  "cloth_shoes",
  "leather_tunic",
  "straw_hat",
  "wizard_hat",
] as const;

export type ClothingItemTypeId = (typeof CLOTHING_ITEM_TYPE_IDS)[number];

export const CLOTHING_ITEM_TYPES: Record<ClothingItemTypeId, ItemTypeDefinition> = {
  cloth_shirt: {
    item_type_id: "cloth_shirt",
    display_name: "Cloth Shirt",
    description:
      "A plain, comfortable shirt of woven cloth, dyed whatever colour its wearer chose.",
    icon_path: "/items/cloth_shirt.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "torso", tintable: true, default_color: "#ef4444" },
  },
  cloth_pants: {
    item_type_id: "cloth_pants",
    display_name: "Cloth Pants",
    description: "Sturdy cloth trousers, dyed to taste.",
    icon_path: "/items/cloth_pants.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "legs", tintable: true, default_color: "#3b82f6" },
  },
  cloth_shoes: {
    item_type_id: "cloth_shoes",
    display_name: "Cloth Shoes",
    description: "Soft-soled cloth shoes, dyed to match an outfit.",
    icon_path: "/items/cloth_shoes.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "feet", tintable: true, default_color: "#1f2937" },
  },
  leather_tunic: {
    item_type_id: "leather_tunic",
    display_name: "Leather Tunic",
    description:
      "A tough tunic of tanned hide, the sort of thing goblins scavenge. Worn on the torso.",
    icon_path: "/items/leather_tunic.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "torso", tintable: false, default_color: "#6b4a26" },
  },
  straw_hat: {
    item_type_id: "straw_hat",
    display_name: "Straw Hat",
    description: "A wide-brimmed hat of woven straw that keeps the sun off.",
    icon_path: "/items/straw_hat.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "head", tintable: false, default_color: "#d9b85c" },
  },
  wizard_hat: {
    item_type_id: "wizard_hat",
    display_name: "Wizard Hat",
    description:
      "A tall, pointed hat with a wide brim, dyed whatever colour its wearer's robes are. The evil wizards never take theirs off.",
    icon_path: "/items/wizard_hat.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "head", tintable: true, default_color: "#2c1747" },
  },
};
