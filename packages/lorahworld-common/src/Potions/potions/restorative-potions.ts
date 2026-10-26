// restorative-potions.ts
//
// The draughts that restore: healing and mana. Neither lays a status
// effect, so each is refused (and kept) when there is nothing for it to
// restore — see `isPotionDrinkPointless`.

import type { IPotionDefinition } from "../PotionDefinition";
import type { PotionId } from "../PotionId";

export const RESTORATIVE_POTIONS = {
  healing: {
    potion_id: "healing",
    item_type_id: "healing_potion",
    display_name: "Potion of Healing",
    description:
      "A flask of warm crimson, sweet with berries and rose petals. Drink it to mend your wounds in a moment — far quicker than a meal.",
    colors: { light: "#ff8a8a", mid: "#d62839", dark: "#6e0d1a" },
    effects: [],
    heal: { amount: 40, duration_seconds: 2 },
  },
  greater_healing: {
    potion_id: "greater_healing",
    item_type_id: "greater_healing_potion",
    display_name: "Potion of Greater Healing",
    description:
      "A healing draught steeped again with honey and mountain edelweiss until it glows like a ruby. Drink it to mend even grave wounds in a moment.",
    colors: { light: "#ffd6a5", mid: "#ff3d68", dark: "#8a0f3a" },
    effects: [],
    heal: { amount: 100, duration_seconds: 3 },
  },
  mana: {
    potion_id: "mana",
    item_type_id: "mana_potion",
    display_name: "Potion of Mana",
    description:
      "A flask of deep, starlit blue that hums faintly against the glass. Drink it to refill your mana at once.",
    colors: { light: "#aebcff", mid: "#3f58e6", dark: "#18207a" },
    effects: [],
    restore_mana: 50,
  },
} as const satisfies Partial<Record<PotionId, IPotionDefinition>>;
