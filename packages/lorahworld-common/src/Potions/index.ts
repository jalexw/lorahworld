// Potions — brewed at an alchemy table (see `@/Crafting`), drunk from the
// hotbar (the `drink` use action) to lay status effects and restore
// health and mana.

export { potionIds, isPotionId } from "./PotionId";
export type { PotionId } from "./PotionId";
export type { IPotionDefinition, IPotionHeal, IPotionColors } from "./PotionDefinition";
export {
  POTIONS,
  getPotionDefinition,
  listPotionDefinitions,
  findPotionForItemType,
  listPotionsLayingEffect,
} from "./potion-registry";
export { RESTORATIVE_POTIONS } from "./potions/restorative-potions";
export { TRAVEL_POTIONS } from "./potions/travel-potions";
export { BATTLE_POTIONS } from "./potions/battle-potions";
export { MYSTIC_POTIONS } from "./potions/mystic-potions";
export {
  MAX_EXTRA_POTION_CHANCE,
  NEUTRAL_ALCHEMY_MODIFIERS,
  alchemyModifiersFromTotals,
  resolveAlchemyModifiers,
} from "./alchemy-modifiers";
export type { IAlchemyModifiers } from "./alchemy-modifiers";
export { resolvePotionDrink, isPotionDrinkPointless } from "./potion-drink";
export type { IPotionDrink, IPotionDrinkerVitals } from "./potion-drink";
