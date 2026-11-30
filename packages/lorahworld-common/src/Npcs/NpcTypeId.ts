// NpcTypeId.ts
//
// Every NPC type: the people a world can have standing in it to talk to —
// the tutorial vale's, and the villagers who stand in every village of the
// overworld and give its quests (see `@/Villages`, `@/Quests`).
// Ids travel on the wire (`npcsInWorld`) and name each NPC's dialog.

export const npcTypeIds = [
  "wren",
  "elder_maren",
  "captain_brannoc",
  "seer_ilsa",
  "pip",
  "beekeeper_tobin",
  "village_elder",
  "village_hunter",
  "village_farmer",
  "village_innkeeper",
  "watch_captain",
] as const satisfies readonly string[];

export type NpcTypeId = (typeof npcTypeIds)[number];

export function isNpcTypeId(value: unknown): value is NpcTypeId {
  return typeof value === "string" && (npcTypeIds as readonly string[]).includes(value);
}
