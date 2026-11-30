import { describe, expect, test } from "bun:test";
import { EMPTY_QUEST_LOG, type TCountQuestIngredient } from "@lorahworld/common/Quests";
import { describeQuestTracker } from "./quest-tracker-view";
import { questLogChime } from "./quest-log-changes";

const carrying = (count: number): TCountQuestIngredient => () => count;

describe("the quest tracker", () => {
  test("shows each quest taken on, its progress, and who to take it back to once done", () => {
    const rows = describeQuestTracker(
      {
        active: [
          { quest_id: "slime_cull", progress: 2 },
          { quest_id: "harvest_help", progress: 0 },
        ],
        completed: [],
      },
      carrying(12),
    );
    expect(rows.map((row) => [row.title, row.objective, row.progress_label, row.ready, row.hint])).toEqual([
      ["Slime Trouble", "Slay 6 slimes", "2 / 6", false, "For the Hunter"],
      ["Harvest Help", "Bring 12 Wheat", "12 / 12", true, "Return to the Farmer of any village"],
    ]);
    expect(rows[0]!.fraction).toBeCloseTo(1 / 3);
    expect(describeQuestTracker(EMPTY_QUEST_LOG, carrying(0))).toEqual([]);
  });
});

describe("the quest log's chime", () => {
  const taken = { active: [{ quest_id: "slime_cull" as const, progress: 0 }], completed: [] };
  test("is a horn for a quest taken on and a fanfare for one handed in, and nothing else", () => {
    expect(questLogChime(EMPTY_QUEST_LOG, taken)).toBe("quest_accepted");
    expect(questLogChime(taken, { active: [], completed: ["slime_cull"] })).toBe("quest_complete");
    expect(questLogChime(taken, { active: [], completed: [] })).toBeNull();
    expect(questLogChime(taken, { active: [{ quest_id: "slime_cull", progress: 1 }], completed: [] })).toBeNull();
  });
});
