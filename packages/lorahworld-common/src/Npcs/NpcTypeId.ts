// NpcTypeId.ts
//
// Every NPC type: the people a world can have standing in it to talk to.
// Ids travel on the wire (`npcsInWorld`) and name each NPC's dialog.

export const npcTypeIds = [
  "wren",
  "elder_maren",
  "captain_brannoc",
  "seer_ilsa",
  "pip",
  "beekeeper_tobin",
] as const satisfies readonly string[];

export type NpcTypeId = (typeof npcTypeIds)[number];

export function isNpcTypeId(value: unknown): value is NpcTypeId {
  return typeof value === "string" && (npcTypeIds as readonly string[]).includes(value);
}
