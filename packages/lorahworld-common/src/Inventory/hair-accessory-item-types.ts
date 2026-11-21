import type { WearableDefinition } from "@/Equipment/WearableDefinition";
import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import { TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

/**
 * What is worn in the hair rather than over it (grouped with the clothes,
 * see `clothing-item-types.ts`): a headband, bows, a ribbon, a flower
 * crown, and the jewellery of a princess — a crown and a tiara. They take
 * the head slot like a hat, but sit *on* the hair instead of pressing it
 * down: the client fits each over the wearer's own hair style (see the
 * client's `HEAD_WEARABLE_MODELS`). The cloth ones take a dye.
 */
export const HAIR_ACCESSORY_ITEM_TYPE_IDS = [
  "headband",
  "hair_bow",
  "polka_dot_bow",
  "hair_ribbon",
  "flower_crown",
  "tiara",
  "princess_crown",
] as const;

export type HairAccessoryItemTypeId = (typeof HAIR_ACCESSORY_ITEM_TYPE_IDS)[number];

function accessory(
  item_type_id: HairAccessoryItemTypeId,
  display_name: string,
  description: string,
  wearable: Omit<WearableDefinition, "slot">,
): ItemTypeDefinition {
  return {
    item_type_id,
    display_name,
    description,
    icon_path: `/items/${item_type_id}.png`,
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable: { slot: "head", ...wearable },
  };
}

export const HAIR_ACCESSORY_ITEM_TYPES: Record<HairAccessoryItemTypeId, ItemTypeDefinition> = {
  headband: accessory(
    "headband",
    "Headband",
    "A smooth, padded band that sits over the hair from ear to ear. Dyed to taste.",
    { tintable: true, default_color: "#ec4899" },
  ),
  hair_bow: accessory(
    "hair_bow",
    "Hair Bow",
    "A big satin bow with two plump loops and trailing tails, worn at the back of the head. Dyed to taste.",
    { tintable: true, default_color: "#fb7185" },
  ),
  polka_dot_bow: accessory(
    "polka_dot_bow",
    "Polka-Dot Bow",
    "A big red bow spotted with white polka dots, worn at the back of the head.",
    {
      tintable: false,
      default_color: "#ef4444",
      pattern: { pattern_id: "polka_dots", accent_color: "#fff7f7" },
    },
  ),
  hair_ribbon: accessory(
    "hair_ribbon",
    "Hair Ribbon",
    "A satin ribbon tied over the hair with a little bow above one ear, its tails trailing behind. Dyed to taste.",
    { tintable: true, default_color: "#7dd3fc" },
  ),
  flower_crown: accessory(
    "flower_crown",
    "Flower Crown",
    "A wreath of meadow flowers woven on a green vine and worn round the head. Woven by hand from a handful of flowers.",
    { tintable: false, default_color: "#4d7c0f" },
  ),
  tiara: accessory(
    "tiara",
    "Jeweled Tiara",
    "A silver tiara set with a pink heart-cut gem between two little peaks.",
    { tintable: false, default_color: "#dfe4ec" },
  ),
  princess_crown: accessory(
    "princess_crown",
    "Princess Crown",
    "A little golden crown with pearl-tipped points and a ruby at the front, from the treasury of a fallen kingdom.",
    { tintable: false, default_color: "#e5b53a" },
  ),
};
