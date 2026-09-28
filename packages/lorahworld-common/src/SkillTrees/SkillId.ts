/**
 * Every skill in every tree. Ids are unique across trees (each definition
 * names the tree it belongs to) and are persisted with the character's
 * progress, so never rename or remove one.
 */
export const skillIds = [
  // Archery
  "steady_draw",
  "honed_arrowheads",
  "far_shot",
  "fletchers_thrift",
  "deadeye",
  "sharpshooter",
  "volley",
] as const satisfies readonly string[];

export type SkillId = (typeof skillIds)[number];

export function isSkillId(value: unknown): value is SkillId {
  return (
    typeof value === "string" && (skillIds as readonly string[]).includes(value)
  );
}
