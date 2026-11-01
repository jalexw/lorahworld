import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import { TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

/**
 * More to wear (grouped with the clothes, see `clothing-item-types.ts`):
 * a knit cap, a cloth tunic and a wizard's robe that hang below the belt,
 * leather boots — and the iron armour, the helmet, cuirass, greaves and
 * boots, each raising the wearer's Defense while worn (`stat_bonuses`, see
 * `@/Equipment`). How each is drawn is the client's: the head pieces are
 * models (`HEAD_WEARABLE_MODELS`), the torso pieces are cut to a style
 * (`TORSO_WEAR_STYLES`: a hem below the belt, or a cuirass over the
 * chest), the greaves to a legwear style and the boots to a footwear style.
 */
export const OUTFIT_ITEM_TYPE_IDS = [
  "knit_cap",
  "cloth_tunic",
  "wizard_robe",
  "leather_boots",
  "iron_helmet",
  "iron_cuirass",
  "iron_greaves",
  "iron_boots",
] as const;

export type OutfitItemTypeId = (typeof OUTFIT_ITEM_TYPE_IDS)[number];

function wearable(
  item_type_id: OutfitItemTypeId,
  display_name: string,
  description: string,
  wearable: NonNullable<ItemTypeDefinition["wearable"]>,
): ItemTypeDefinition {
  return {
    item_type_id,
    display_name,
    description,
    icon_path: `/items/${item_type_id}.png`,
    max_stack_size: TOOL_ITEM_MAX_STACK_SIZE,
    use_action: { kind: "equip" },
    wearable,
  };
}

export const OUTFIT_ITEM_TYPES: Record<OutfitItemTypeId, ItemTypeDefinition> = {
  knit_cap: wearable(
    "knit_cap",
    "Knit Cap",
    "A snug, ribbed cap of knitted wool with a turned-up brim, for cold mornings. Dyed to taste.",
    { slot: "head", tintable: true, default_color: "#b91c1c" },
  ),
  cloth_tunic: wearable(
    "cloth_tunic",
    "Cloth Tunic",
    "A long-sleeved tunic of woven cloth that falls past the belt to the middle of the thigh. Dyed to taste.",
    { slot: "torso", tintable: true, default_color: "#4d7c0f" },
  ),
  wizard_robe: wearable(
    "wizard_robe",
    "Wizard's Robe",
    "A flowing robe that sweeps nearly to the ground, trimmed darker at the hem. The evil wizards wear theirs in deep purple.",
    { slot: "torso", tintable: true, default_color: "#2c1747" },
  ),
  leather_boots: wearable(
    "leather_boots",
    "Leather Boots",
    "Sturdy boots of tanned hide that lace halfway up the shin, good for muddy roads.",
    { slot: "feet", tintable: false, default_color: "#6b4226" },
  ),
  iron_helmet: wearable(
    "iron_helmet",
    "Iron Helmet",
    "A rounded iron helm with a riveted brow band and a nose guard. Raises Defense while worn.",
    { slot: "head", tintable: false, default_color: "#a3acb6", stat_bonuses: { defense: 2 } },
  ),
  iron_cuirass: wearable(
    "iron_cuirass",
    "Iron Cuirass",
    "A breastplate and backplate of hammered iron with rounded pauldrons over the shoulders. Raises Defense while worn.",
    { slot: "torso", tintable: false, default_color: "#a3acb6", stat_bonuses: { defense: 3 } },
  ),
  iron_greaves: wearable(
    "iron_greaves",
    "Iron Greaves",
    "Iron plates strapped over close-fitting leggings, guarding the thighs and shins. Raises Defense while worn.",
    { slot: "legs", tintable: false, default_color: "#8f99a4", stat_bonuses: { defense: 2 } },
  ),
  iron_boots: wearable(
    "iron_boots",
    "Iron Boots",
    "Heavy boots shod and cuffed in iron. Raises Defense while worn.",
    { slot: "feet", tintable: false, default_color: "#8f99a4", stat_bonuses: { defense: 1 } },
  ),
};
