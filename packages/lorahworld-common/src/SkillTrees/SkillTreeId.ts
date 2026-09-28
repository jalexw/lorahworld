/**
 * Every skill tree a character can progress in. A tree is trained by doing
 * its thing (archery: wounding mobs with arrows), which earns experience;
 * every level earned is a skill point to spend on the tree's skills. Adding
 * a tree is an id here, a definition and its skills (see `skill-registry.ts`)
 * — the progress schema, the wire events, the skills dialog and the wiki all
 * walk this list.
 */
export const skillTreeIds = ["archery"] as const satisfies readonly string[];

export type SkillTreeId = (typeof skillTreeIds)[number];

export function isSkillTreeId(value: unknown): value is SkillTreeId {
  return (
    typeof value === "string" && (skillTreeIds as readonly string[]).includes(value)
  );
}
