// quest-log-changes.ts
//
// What changed between two quest logs the server sent, for the chime it
// deserves: a quest handed in (gone from the active ones, and among the
// completed) — the little fanfare —, else a quest taken on — the horn —,
// else nothing (progress counted, a quest given up). Pure.

import type { IQuestLog } from "@lorahworld/common/Quests";

export type TQuestLogChime = "quest_complete" | "quest_accepted";

export function questLogChime(before: IQuestLog, after: IQuestLog): TQuestLogChime | null {
  const active_after = new Set(after.active.map((entry) => entry.quest_id));
  const active_before = new Set(before.active.map((entry) => entry.quest_id));
  const handed_in = before.active.some(
    (entry) => !active_after.has(entry.quest_id) && after.completed.includes(entry.quest_id),
  );
  if (handed_in) {
    return "quest_complete";
  }
  return after.active.some((entry) => !active_before.has(entry.quest_id)) ? "quest_accepted" : null;
}
