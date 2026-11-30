// registry.ts
//
// Every quest (see `QuestDefinition.ts`), by id, and who gives which.

import type { NpcTypeId } from "@/Npcs/NpcTypeId";
import type { IQuestDefinition } from "./QuestDefinition";
import { questIds, type QuestId } from "./QuestId";
import { SLIME_CULL_QUEST } from "./quests/slime-cull";
import { GOBLIN_RAIDERS_QUEST } from "./quests/goblin-raiders";
import { BEAR_HUNT_QUEST } from "./quests/bear-hunt";
import { HARVEST_HELP_QUEST } from "./quests/harvest-help";
import { WOOL_FOR_WINTER_QUEST } from "./quests/wool-for-winter";
import { HONEY_HARVEST_QUEST } from "./quests/honey-harvest";
import { FISH_SUPPER_QUEST } from "./quests/fish-supper";
import { BERRY_PICKING_QUEST } from "./quests/berry-picking";
import { NIGHT_WATCH_QUEST } from "./quests/night-watch";
import { SPIDER_WEBS_QUEST } from "./quests/spider-webs";
import { RIFT_BREAKER_QUEST } from "./quests/rift-breaker";
import { STRONGHOLDS_QUEST } from "./quests/strongholds";

export const QUESTS: Readonly<Record<QuestId, IQuestDefinition>> = {
  slime_cull: SLIME_CULL_QUEST,
  goblin_raiders: GOBLIN_RAIDERS_QUEST,
  bear_hunt: BEAR_HUNT_QUEST,
  harvest_help: HARVEST_HELP_QUEST,
  wool_for_winter: WOOL_FOR_WINTER_QUEST,
  honey_harvest: HONEY_HARVEST_QUEST,
  fish_supper: FISH_SUPPER_QUEST,
  berry_picking: BERRY_PICKING_QUEST,
  night_watch: NIGHT_WATCH_QUEST,
  spider_webs: SPIDER_WEBS_QUEST,
  rift_breaker: RIFT_BREAKER_QUEST,
  strongholds: STRONGHOLDS_QUEST,
};

export function getQuestDefinition(quest_id: QuestId): IQuestDefinition {
  const definition: IQuestDefinition | undefined = QUESTS[quest_id];
  if (!definition) {
    throw new Error(`Unknown quest: '${String(quest_id)}'`);
  }
  return definition;
}

/** Every quest, in the id list's order. */
export function listQuests(): readonly IQuestDefinition[] {
  return questIds.map((quest_id) => QUESTS[quest_id]);
}

/** The quests an NPC type gives, in the id list's order. */
export function listQuestsGivenBy(npc_type_id: NpcTypeId): readonly IQuestDefinition[] {
  return listQuests().filter((quest) => quest.giver === npc_type_id);
}
