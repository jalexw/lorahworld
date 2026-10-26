// mystic-potions.ts
//
// The stranger brews: a still mind that drinks in mana, a draught that
// hides you from monsters, and one that makes you glow. See
// `@/StatusEffects` (clarity, concealed, lumen).

import type { IPotionDefinition } from "../PotionDefinition";
import type { PotionId } from "../PotionId";

export const MYSTIC_POTIONS = {
  clarity: {
    potion_id: "clarity",
    item_type_id: "clarity_potion",
    display_name: "Potion of Clarity",
    description:
      "A calming violet tea of lavender and honey. Drink it and your mind stills, so mana flows back to you far faster.",
    colors: { light: "#e4caff", mid: "#9b5de5", dark: "#45197a" },
    effects: [{ effect_id: "clarity", duration_seconds: 60 }],
  },
  shadows: {
    potion_id: "shadows",
    item_type_id: "shadows_potion",
    display_name: "Potion of Shadows",
    description:
      "An inky draught of nightshade and mushroom that swallows the light. Drink it and monsters cannot sense you — until you strike one.",
    colors: { light: "#8d82ad", mid: "#3d2f5c", dark: "#140d26" },
    effects: [{ effect_id: "concealed", duration_seconds: 60 }],
  },
  glowing: {
    potion_id: "glowing",
    item_type_id: "glowing_potion",
    display_name: "Potion of Glowing",
    description:
      "A golden brew with a torch's ember and sunflower seeds steeped in it, shining in its flask. Drink it and a mote of light follows at your shoulder, lighting the dark.",
    colors: { light: "#fffbe0", mid: "#ffd23f", dark: "#9a6a00" },
    effects: [{ effect_id: "lumen", duration_seconds: 300 }],
  },
} as const satisfies Partial<Record<PotionId, IPotionDefinition>>;
