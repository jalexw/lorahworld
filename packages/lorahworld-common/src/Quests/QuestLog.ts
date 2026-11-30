// QuestLog.ts
//
// A character's quests: those taken on and not yet handed in (`active`,
// in the order taken, each with its progress — the kills or clears counted
// so far; a gathering quest counts what is carried instead and keeps 0),
// and those handed in at least once (`completed`, registry order, once
// each — a repeatable quest stays offered all the same). Carried with the
// character between worlds and visits (`PersistedCharacterState.quests`)
// and sent to its player (`questLog`). Import-light, so the persisted
// state's schema can use it.

import type { z as zod } from "zod";
import { isQuestId, questIds, type QuestId } from "./QuestId";

export interface IActiveQuest {
  readonly quest_id: QuestId;
  /** Kills or clears counted so far (never past the objective's count; 0 for gathering). */
  readonly progress: number;
}

/** A quest log (the functions here never change one in place: they return a new log). */
export interface IQuestLog {
  readonly active: IActiveQuest[];
  readonly completed: QuestId[];
}

export const EMPTY_QUEST_LOG: IQuestLog = Object.freeze({
  active: [] as IActiveQuest[],
  completed: [] as QuestId[],
});

function isActiveQuestLike(value: unknown): value is { quest_id: unknown; progress: unknown } {
  return typeof value === "object" && value !== null && "quest_id" in value;
}

/**
 * A saved log with every quest the registry no longer knows dropped, each
 * active quest once (the first), progress a whole number from 0, and the
 * completed list in registry order without repeats.
 */
export function normalizeQuestLog(value: unknown): IQuestLog {
  if (typeof value !== "object" || value === null) {
    return EMPTY_QUEST_LOG;
  }
  const raw = value as { active?: unknown; completed?: unknown };
  const seen = new Set<QuestId>();
  const active: IActiveQuest[] = [];
  for (const entry of Array.isArray(raw.active) ? raw.active : []) {
    if (!isActiveQuestLike(entry) || !isQuestId(entry.quest_id) || seen.has(entry.quest_id)) {
      continue;
    }
    seen.add(entry.quest_id);
    const progress = typeof entry.progress === "number" && Number.isFinite(entry.progress)
      ? Math.max(0, Math.floor(entry.progress))
      : 0;
    active.push({ quest_id: entry.quest_id, progress });
  }
  const completed_ids = new Set((Array.isArray(raw.completed) ? raw.completed : []).filter(isQuestId));
  return { active, completed: questIds.filter((id) => completed_ids.has(id)) };
}

export function createActiveQuestSchema(z: typeof zod) {
  return z
    .object({
      quest_id: z.enum(questIds),
      progress: z.number().int().nonnegative(),
    })
    .required({ quest_id: true, progress: true })
    .strict();
}

/**
 * A quest log. A saved quest the registry no longer knows is dropped
 * rather than failing the character's whole saved state.
 */
export function createQuestLogSchema(z: typeof zod) {
  return z.preprocess(
    (value: unknown): unknown => (typeof value === "object" && value !== null ? normalizeQuestLog(value) : value),
    z
      .object({
        active: z.array(createActiveQuestSchema(z)),
        completed: z.array(z.enum(questIds)),
      })
      .required({ active: true, completed: true })
      .strict(),
  );
}

/** A deep copy (logs live in the mutable game state). */
export function cloneQuestLog(log: IQuestLog): IQuestLog {
  return {
    active: log.active.map((entry) => ({ ...entry })),
    completed: [...log.completed],
  };
}

/** Whether the log holds nothing at all (kept out of the save). */
export function isQuestLogEmpty(log: IQuestLog): boolean {
  return log.active.length === 0 && log.completed.length === 0;
}
