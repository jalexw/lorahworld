import { describe, expect, test } from "bun:test";
import { EMPTY_QUEST_LOG } from "@lorahworld/common/Quests";
import { npcMarker, questNpcTypeId } from "./npc-quest-marker";

describe("the marker over an NPC", () => {
  test("is the tutorial's '!' over whoever the step sends the player to", () => {
    const wren = questNpcTypeId({ step_id: "wake" });
    expect(npcMarker("wren", wren, EMPTY_QUEST_LOG, () => 0)).toBe("!");
    expect(npcMarker("pip", wren, EMPTY_QUEST_LOG, () => 0)).toBeNull();
  });

  test("is a '!' over a villager with a quest on offer and a '?' over one waiting for a quest that is done", () => {
    expect(npcMarker("village_hunter", null, EMPTY_QUEST_LOG, () => 0)).toBe("!");
    const taken = { active: [{ quest_id: "slime_cull" as const, progress: 2 }], completed: [] };
    expect(npcMarker("village_hunter", null, taken, () => 0)).toBeNull();
    const done = { active: [{ quest_id: "slime_cull" as const, progress: 6 }], completed: [] };
    expect(npcMarker("village_hunter", null, done, () => 0)).toBe("?");
  });
});
