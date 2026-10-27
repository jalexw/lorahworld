/**
 * Every potion that can be brewed. A potion is data — the status effects
 * it lays on whoever drinks it, the health and mana it restores — and each
 * one is an item (`Inventory/potion-item-types.ts`, the potion's
 * `item_type_id`) whose use action is `drink`. Adding one is an id here, a
 * definition in `potions/`, its item and a brewing recipe
 * (`@/Crafting`); the drinking, the HUD and the wiki walk the registry.
 */
export const potionIds = [
  "healing",
  "greater_healing",
  "mana",
  "swiftness",
  "featherfall",
  "water_walking",
  "water_breathing",
  "stoneskin",
  "might",
  "clarity",
  "shadows",
  "glowing",
  "warding",
] as const satisfies readonly string[];

export type PotionId = (typeof potionIds)[number];

export function isPotionId(value: unknown): value is PotionId {
  return typeof value === "string" && (potionIds as readonly string[]).includes(value);
}
