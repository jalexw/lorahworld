/**
 * Every status effect a spell (or a potion, `@/Potions`) can lay on a
 * player or a mob. A status effect
 * is a timed condition — a buff on a player (haste, a barrier, footing on
 * water) or a debuff on a mob (bound, chilled, burning, mired) — carried on the
 * entity's state with the tick it wears off (see `StatusEffectInstance.ts`)
 * and read wherever the simulation resolves what it changes. Adding one is
 * an id here, a definition in `effects/`, and a read at the site it
 * changes; the wire events, the HUD and the wiki walk the registry. Ids are
 * sent to clients, never persisted.
 */
export const statusEffectIds = [
  // On players
  "haste",
  "water_walking",
  "featherfall",
  "barrier",
  "stoneskin",
  "empowered",
  "clarity",
  "concealed",
  "lumen",
  "flame_ward",
  "water_breathing",
  // On mobs
  "bound",
  "chilled",
  "burning",
  "mired",
] as const satisfies readonly string[];

export type StatusEffectId = (typeof statusEffectIds)[number];

export function isStatusEffectId(value: unknown): value is StatusEffectId {
  return (
    typeof value === "string" &&
    (statusEffectIds as readonly string[]).includes(value)
  );
}
