// battle-potions.ts
//
// The elixirs of the fight: harder skin, harder blows, a ward that soaks
// up hits. The damage step reads each one's status effect — see
// `@/StatusEffects` (stoneskin, empowered, barrier).

import type { IPotionDefinition } from "../PotionDefinition";
import type { PotionId } from "../PotionId";

export const BATTLE_POTIONS = {
  stoneskin: {
    potion_id: "stoneskin",
    item_type_id: "stoneskin_potion",
    display_name: "Potion of Stoneskin",
    description:
      "A gritty grey slurry of ground stone and moss. Drink it and your skin hardens like granite, softening every hit you take.",
    colors: { light: "#ddd5c6", mid: "#8f8577", dark: "#433c33" },
    effects: [{ effect_id: "stoneskin", duration_seconds: 90, magnitude: 0.25 }],
  },
  might: {
    potion_id: "might",
    item_type_id: "might_potion",
    display_name: "Potion of Might",
    description:
      "A thick, ember-orange broth of game and poppy that burns all the way down. Drink it and every blow, spell and arrow hits harder.",
    colors: { light: "#ffcf8a", mid: "#f0701a", dark: "#7a2804" },
    effects: [{ effect_id: "empowered", duration_seconds: 90, magnitude: 0.2 }],
  },
  warding: {
    potion_id: "warding",
    item_type_id: "warding_potion",
    display_name: "Potion of Warding",
    description:
      "A silvery draught with a chip of rune-carved stone dissolving in it. Drink it to raise a shell of defensive magic that soaks up the hits you take.",
    colors: { light: "#f2f9ff", mid: "#9fc7e8", dark: "#46739c" },
    effects: [{ effect_id: "barrier", duration_seconds: 60, magnitude: 30 }],
  },
} as const satisfies Partial<Record<PotionId, IPotionDefinition>>;
