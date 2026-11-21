import type { WearableDefinition } from "@/Equipment/WearableDefinition";
import type { ItemTypeDefinition } from "./ItemTypeDefinition";
import { TOOL_ITEM_MAX_STACK_SIZE } from "./stack-sizes";

/**
 * The dresses, skirts and blouses (grouped with the clothes, see
 * `clothing-item-types.ts`): frothy tutus and tiered ruffle skirts, sundresses,
 * puff-sleeved tea and party dresses, a princess's ball gown, and printed
 * cloth — polka dots, gingham, candy stripes, hearts, stars, ditsy florals
 * and strawberries (the `pattern`, see `@/Equipment/FabricPattern.ts`). A
 * dress is a torso piece whose skirt hangs below the belt, like a robe. How
 * each is cut — sleeves, neckline, sash, tiers — is the client's
 * (`TORSO_WEAR_STYLES`, `LEGWEAR_STYLES`). The printed pieces carry their own
 * colours; the plain ones take a dye.
 */
export const DRESS_ITEM_TYPE_IDS = [
  "tutu",
  "ruffle_skirt",
  "polka_dot_skirt",
  "gingham_skirt",
  "heart_skirt",
  "sundress",
  "strawberry_sundress",
  "gingham_dress",
  "floral_tea_dress",
  "party_dress",
  "ball_gown",
  "starlight_gown",
  "puff_sleeve_blouse",
  "candy_stripe_top",
] as const;

export type DressItemTypeId = (typeof DRESS_ITEM_TYPE_IDS)[number];

function wearable(
  item_type_id: DressItemTypeId,
  display_name: string,
  description: string,
  wearable: WearableDefinition,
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

export const DRESS_ITEM_TYPES: Record<DressItemTypeId, ItemTypeDefinition> = {
  tutu: wearable(
    "tutu",
    "Tulle Tutu",
    "Layer upon layer of frothy tulle that stands out from the hips and bounces with every step. Dyed to taste.",
    { slot: "legs", tintable: true, default_color: "#f9a8d4" },
  ),
  ruffle_skirt: wearable(
    "ruffle_skirt",
    "Tiered Ruffle Skirt",
    "Three gathered tiers, each frillier than the last, falling just above the knee. Dyed to taste.",
    { slot: "legs", tintable: true, default_color: "#c4b5fd" },
  ),
  polka_dot_skirt: wearable(
    "polka_dot_skirt",
    "Polka-Dot Skirt",
    "A full, swishy circle skirt in cherry red, spotted all over with white polka dots.",
    {
      slot: "legs",
      tintable: false,
      default_color: "#dc2626",
      pattern: { pattern_id: "polka_dots", accent_color: "#fff7f7" },
    },
  ),
  gingham_skirt: wearable(
    "gingham_skirt",
    "Gingham Skirt",
    "A short pleated skirt in pink and white gingham, as sweet as a picnic.",
    {
      slot: "legs",
      tintable: false,
      default_color: "#f472b6",
      pattern: { pattern_id: "gingham", accent_color: "#fff5fa" },
    },
  ),
  heart_skirt: wearable(
    "heart_skirt",
    "Sweetheart Skirt",
    "A knee-length skirt of blush-pink cloth printed with little red hearts.",
    {
      slot: "legs",
      tintable: false,
      default_color: "#fbcfe8",
      pattern: { pattern_id: "hearts", accent_color: "#e11d48" },
    },
  ),
  sundress: wearable(
    "sundress",
    "Sundress",
    "A light, sleeveless dress with a scooped neck and a skirt that swings to the knee. Dyed to taste.",
    { slot: "torso", tintable: true, default_color: "#fde047" },
  ),
  strawberry_sundress: wearable(
    "strawberry_sundress",
    "Strawberry Sundress",
    "A sleeveless cream sundress printed with ripe strawberries, tied at the waist with a red sash.",
    {
      slot: "torso",
      tintable: false,
      default_color: "#fff4e0",
      pattern: { pattern_id: "strawberries", accent_color: "#e11d48", detail_color: "#16a34a" },
    },
  ),
  gingham_dress: wearable(
    "gingham_dress",
    "Gingham Picnic Dress",
    "Blue and white gingham with puffed sleeves, a square neck and a white sash tied in a bow at the back.",
    {
      slot: "torso",
      tintable: false,
      default_color: "#60a5fa",
      pattern: { pattern_id: "gingham", accent_color: "#f8fbff" },
    },
  ),
  floral_tea_dress: wearable(
    "floral_tea_dress",
    "Floral Tea Dress",
    "A midi dress of cream cloth scattered with tiny pink flowers, with puffed sleeves and a sweetheart neckline.",
    {
      slot: "torso",
      tintable: false,
      default_color: "#fdf6ec",
      pattern: { pattern_id: "florals", accent_color: "#f472b6", detail_color: "#facc15" },
    },
  ),
  party_dress: wearable(
    "party_dress",
    "Frilly Party Dress",
    "A short dress with puffed sleeves, a skirt of tiered frills and a white sash bow — made for twirling. Dyed to taste.",
    { slot: "torso", tintable: true, default_color: "#f472b6" },
  ),
  ball_gown: wearable(
    "ball_gown",
    "Princess Ball Gown",
    "A gown fit for a princess: a sweetheart bodice, puffed sleeves, a sash tied in a great bow and a sweeping, tiered skirt to the floor. Dyed to taste.",
    { slot: "torso", tintable: true, default_color: "#f9a8d4" },
  ),
  starlight_gown: wearable(
    "starlight_gown",
    "Starlight Gown",
    "A floor-length gown of midnight blue with long sleeves, scattered with golden stars like the night sky.",
    {
      slot: "torso",
      tintable: false,
      default_color: "#1e1b4b",
      pattern: { pattern_id: "stars", accent_color: "#fcd34d", detail_color: "#e0e7ff" },
    },
  ),
  puff_sleeve_blouse: wearable(
    "puff_sleeve_blouse",
    "Puff-Sleeve Blouse",
    "A soft blouse with round, gathered puff sleeves. Dyed to taste.",
    { slot: "torso", tintable: true, default_color: "#fff7ed" },
  ),
  candy_stripe_top: wearable(
    "candy_stripe_top",
    "Candy-Stripe Top",
    "A short-sleeved top in pink and white stripes, sweet as a stick of rock.",
    {
      slot: "torso",
      tintable: false,
      default_color: "#f472b6",
      pattern: { pattern_id: "candy_stripes", accent_color: "#fff5fa" },
    },
  ),
};
