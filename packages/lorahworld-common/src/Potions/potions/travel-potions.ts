// travel-potions.ts
//
// The elixirs of the road: quicker feet, gentler falls, footing on water
// and breath beneath it. Each lays a status effect the movement step (and
// so client prediction) or the drowning step reads — see `@/StatusEffects`.

import type { IPotionDefinition } from "../PotionDefinition";
import type { PotionId } from "../PotionId";

export const TRAVEL_POTIONS = {
  swiftness: {
    potion_id: "swiftness",
    item_type_id: "swiftness_potion",
    display_name: "Potion of Swiftness",
    description:
      "A fizzing green tonic of dandelion and malted wheat. Drink it to quicken your feet for a long while.",
    colors: { light: "#e6ffa1", mid: "#8fd61c", dark: "#3f6b05" },
    effects: [{ effect_id: "haste", duration_seconds: 120, magnitude: 0.25 }],
  },
  featherfall: {
    potion_id: "featherfall",
    item_type_id: "featherfall_potion",
    display_name: "Potion of Featherfall",
    description:
      "A pale, cloudy draught with a downy feather drifting in it. Drink it to jump higher and float gently down from any height.",
    colors: { light: "#f6f3ff", mid: "#c3b6f2", dark: "#6c5cae" },
    effects: [{ effect_id: "featherfall", duration_seconds: 120 }],
  },
  water_walking: {
    potion_id: "water_walking",
    item_type_id: "water_walking_potion",
    display_name: "Potion of Water Walking",
    description:
      "A cold teal elixir, chilled with lake ice and lily. Drink it and open water bears you up like solid ground — mind where you stand when it wears off.",
    colors: { light: "#a8fff0", mid: "#1fbfa5", dark: "#0b5a50" },
    effects: [{ effect_id: "water_walking", duration_seconds: 90 }],
  },
  water_breathing: {
    potion_id: "water_breathing",
    item_type_id: "water_breathing_potion",
    display_name: "Potion of Water Breathing",
    description:
      "A briny, sea-blue brew of lily and fern that tastes of the deep. Drink it to breathe under water for a long while.",
    colors: { light: "#9be7ff", mid: "#2196c9", dark: "#0b3f5e" },
    effects: [{ effect_id: "water_breathing", duration_seconds: 180 }],
  },
} as const satisfies Partial<Record<PotionId, IPotionDefinition>>;
