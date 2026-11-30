// quest-log-changes.ts
//
// The changes a quest log goes through, as pure functions returning a new
// log (or the same one, unchanged): a quest taken on, given up or handed
// in, and a kill or a dungeon cleared counted towards every quest taken on
// that asks for it. The server applies them (`GameState/simulation/quests/`).

import type { MobTypeId } from "@/Combat/MobTypeDefinition";
import { questIds, type QuestId } from "./QuestId";
import type { IActiveQuest, IQuestLog } from "./QuestLog";
import { getQuestDefinition } from "./registry";
import { questObjectiveTarget } from "./quest-objectives";

/** The log with the quest taken on (progress 0); unchanged if it already is. */
export function withQuestStarted(log: IQuestLog, quest_id: QuestId): IQuestLog {
  if (log.active.some((entry) => entry.quest_id === quest_id)) {
    return log;
  }
  return { active: [...log.active, { quest_id, progress: 0 }], completed: log.completed };
}

/** The log with the quest given up (its progress lost); unchanged if it was not taken on. */
export function withQuestAbandoned(log: IQuestLog, quest_id: QuestId): IQuestLog {
  if (!log.active.some((entry) => entry.quest_id === quest_id)) {
    return log;
  }
  return { active: log.active.filter((entry) => entry.quest_id !== quest_id), completed: log.completed };
}

/** The log with the quest handed in: no longer active, and among the completed. */
export function withQuestCompleted(log: IQuestLog, quest_id: QuestId): IQuestLog {
  const completed = new Set<QuestId>([...log.completed, quest_id]);
  return {
    active: log.active.filter((entry) => entry.quest_id !== quest_id),
    completed: questIds.filter((id) => completed.has(id)),
  };
}

/** A log after counting something, and the quests it moved on. */
export interface IQuestCredit {
  readonly log: IQuestLog;
  readonly progressed: readonly QuestId[];
}

function credit(log: IQuestLog, counts: (entry: IActiveQuest) => boolean): IQuestCredit {
  const progressed: QuestId[] = [];
  const active: IActiveQuest[] = log.active.map((entry) => {
    const target = questObjectiveTarget(getQuestDefinition(entry.quest_id).objective);
    if (entry.progress >= target || !counts(entry)) {
      return entry;
    }
    progressed.push(entry.quest_id);
    return { quest_id: entry.quest_id, progress: entry.progress + 1 };
  });
  return progressed.length > 0 ? { log: { active, completed: log.completed }, progressed } : { log, progressed };
}

/** A mob of this type slain by the player: one more for each slaying quest after it. */
export function creditQuestKill(log: IQuestLog, mob_type_id: MobTypeId): IQuestCredit {
  return credit(log, (entry) => {
    const objective = getQuestDefinition(entry.quest_id).objective;
    return objective.kind === "slay" && objective.mob_type_ids.includes(mob_type_id);
  });
}

/** A dungeon cleared with the player in it: one more for each quest asking for clears. */
export function creditQuestDungeonClear(log: IQuestLog): IQuestCredit {
  return credit(log, (entry) => getQuestDefinition(entry.quest_id).objective.kind === "clear_dungeon");
}
