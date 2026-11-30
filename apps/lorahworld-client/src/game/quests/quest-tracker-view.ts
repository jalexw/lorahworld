// quest-tracker-view.ts
//
// What the quest tracker shows for the quests the player has taken on:
// each one's name, its objective in a few words, how far along it is
// ("3 / 6" — a gathering quest counted from what they carry), and, once it
// is done, who to take it back to. In the order the quests were taken.
// Pure.

import {
  describeQuestObjective,
  getQuestDefinition,
  isQuestObjectiveMet,
  questObjectiveProgress,
  questObjectiveTarget,
  type IQuestLog,
  type TCountQuestIngredient,
} from "@lorahworld/common/Quests";
import { getNpcTypeDefinition } from "@lorahworld/common/Npcs";

export interface IQuestTrackerRow {
  quest_id: string;
  title: string;
  objective: string;
  progress_label: string;
  /** 0..1 */
  fraction: number;
  ready: boolean;
  /** "Return to the Hunter" once ready, else who gave it. */
  hint: string;
}

export function describeQuestTracker(log: IQuestLog, countIngredient: TCountQuestIngredient): IQuestTrackerRow[] {
  return log.active.map((entry) => {
    const quest = getQuestDefinition(entry.quest_id);
    const target = questObjectiveTarget(quest.objective);
    const progress = questObjectiveProgress(quest, entry.progress, countIngredient);
    const ready = isQuestObjectiveMet(quest, entry.progress, countIngredient);
    const giver = getNpcTypeDefinition(quest.giver).display_name;
    return {
      quest_id: quest.quest_id,
      title: quest.display_name,
      objective: describeQuestObjective(quest.objective),
      progress_label: `${progress} / ${target}`,
      fraction: target > 0 ? progress / target : 1,
      ready,
      hint: ready ? `Return to the ${giver} of any village` : `For the ${giver}`,
    };
  });
}
