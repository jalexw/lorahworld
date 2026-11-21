import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import { TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";
import { OUTFIT_ITEM_TYPE_IDS, OUTFIT_ITEM_TYPES } from "./outfit-item-types";
import { DRESS_ITEM_TYPE_IDS, DRESS_ITEM_TYPES } from "./dress-item-types";
import {
  HAIR_ACCESSORY_ITEM_TYPE_IDS,
  HAIR_ACCESSORY_ITEM_TYPES,
} from "./hair-accessory-item-types";

/**
 * The clothes: wearable item types (see `@/Equipment`). Each names the
 * equipment slot it is worn in and whether it takes a dye — the cloth
 * pieces do, and the shirt, pants and shoes are what a character is granted
 * on their first join, dyed their appearance's default colours. The legs
 * slot holds trousers of several cuts (the cloth pants, shorts, fitted
 * leather trousers, flared trousers) and skirts (pleated, knee-length,
 * long); how each is drawn is the client's `LEGWEAR_STYLES`. More pieces —
 * a knit cap, a tunic, a robe, boots and the iron armour — are defined in
 * `outfit-item-types.ts`, the dresses, skirts and blouses — tutus, ruffles,
 * gowns and printed cloth — in `dress-item-types.ts`, and the headbands,
 * bows, ribbons, flower crown, tiara and princess crown in
 * `hair-accessory-item-types.ts`, all listed here too. Like tools, a piece of clothing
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
  "cloth_shorts",
  "leather_trousers",
  "flared_trousers",
  "pleated_skirt",
  "cloth_skirt",
  "long_skirt",
  ...OUTFIT_ITEM_TYPE_IDS,
  ...DRESS_ITEM_TYPE_IDS,
  ...HAIR_ACCESSORY_ITEM_TYPE_IDS,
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
  cloth_shorts: {
    item_type_id: "cloth_shorts",
    display_name: "Cloth Shorts",
    description: "Light cloth shorts cut above the knee, for warm days and wading. Dyed to taste.",
    icon_path: "/items/cloth_shorts.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "legs", tintable: true, default_color: "#b08d57" },
  },
  leather_trousers: {
    item_type_id: "leather_trousers",
    display_name: "Leather Trousers",
    description:
      "Close-fitting trousers of tanned hide that hug the leg and shrug off brambles.",
    icon_path: "/items/leather_trousers.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "legs", tintable: false, default_color: "#5a3d22" },
  },
  flared_trousers: {
    item_type_id: "flared_trousers",
    display_name: "Flared Trousers",
    description: "Cloth trousers that hang loose from the knee and flare wide at the cuff. Dyed to taste.",
    icon_path: "/items/flared_trousers.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "legs", tintable: true, default_color: "#3f5f9a" },
  },
  pleated_skirt: {
    item_type_id: "pleated_skirt",
    display_name: "Pleated Skirt",
    description: "A short skirt pressed into crisp pleats that swing with every step. Dyed to taste.",
    icon_path: "/items/pleated_skirt.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "legs", tintable: true, default_color: "#be185d" },
  },
  cloth_skirt: {
    item_type_id: "cloth_skirt",
    display_name: "Cloth Skirt",
    description: "A simple knee-length skirt of soft cloth, flaring gently from the hips. Dyed to taste.",
    icon_path: "/items/cloth_skirt.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "legs", tintable: true, default_color: "#0f766e" },
  },
  long_skirt: {
    item_type_id: "long_skirt",
    display_name: "Long Skirt",
    description:
      "A flowing skirt that falls nearly to the ankles in soft folds, finished with a darker hem. Dyed to taste.",
    icon_path: "/items/long_skirt.png",
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "legs", tintable: true, default_color: "#6d28d9" },
  },
  ...OUTFIT_ITEM_TYPES,
  ...DRESS_ITEM_TYPES,
  ...HAIR_ACCESSORY_ITEM_TYPES,
};
