// QuestId.ts
//
// Every quest the villagers give. Ids travel on the wire (`questLog`) and
// are kept with each character (`PersistedCharacterState.quests`), so a
// quest that is retired keeps its id out of this list and saved logs drop
// it (`normalizeQuestLog`). Append new quests; the order is the order the
// wiki and a giver's dialog list them in.

export const questIds = [
  "slime_cull",
  "goblin_raiders",
  "bear_hunt",
  "harvest_help",
  "wool_for_winter",
  "honey_harvest",
  "fish_supper",
  "berry_picking",
  "night_watch",
  "spider_webs",
  "rift_breaker",
  "strongholds",
] as const satisfies readonly string[];

export type QuestId = (typeof questIds)[number];

export function isQuestId(value: unknown): value is QuestId {
  return typeof value === "string" && (questIds as readonly string[]).includes(value);
}
