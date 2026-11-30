/**
 * Every skill tree a character can progress in. A tree is trained by doing
 * its thing (archery: wounding mobs with arrows; stamina: sprinting), which
 * earns experience; every level earned is a skill point to spend on the
 * tree's skills. Adding a tree is an id here, a definition and its skills
 * (see `skill-registry.ts`) — the progress schema, the wire events, the
 * skills dialog and the wiki all walk this list. The order is the order
 * the skills dialog and the wiki show them in.
 */
export const skillTreeIds = [
  "archery",
  "swordsmanship",
  "axemanship",
  "fire_magic",
  "water_magic",
  "wind_magic",
  "earth_magic",
  "life_magic",
  "arcane_magic",
  "frost_magic",
  "enchantment",
  "stamina",
  "botany",
  "alchemy",
  "fishing",
] as const satisfies readonly string[];

export type SkillTreeId = (typeof skillTreeIds)[number];

export function isSkillTreeId(value: unknown): value is SkillTreeId {
  return (
    typeof value === "string" && (skillTreeIds as readonly string[]).includes(value)
  );
}

/**
 * How the skills dialog and the wiki group trees: weapons, the magic
 * schools, the body's own disciplines, gathering from the land and the
 * water (botany — farming; fishing) and making things (alchemy — brewing
 * potions).
 */
export const skillTreeCategoryIds = [
  "combat",
  "magic",
  "body",
  "gathering",
  "crafting",
] as const satisfies readonly string[];

export type SkillTreeCategoryId = (typeof skillTreeCategoryIds)[number];

export const SKILL_TREE_CATEGORY_NAMES: Record<SkillTreeCategoryId, string> = {
  combat: "Weapons",
  magic: "Magic",
  body: "Body",
  gathering: "Gathering",
  crafting: "Crafting",
};
