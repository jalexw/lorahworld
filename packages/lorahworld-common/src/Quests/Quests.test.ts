import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { getNpcTypeDefinition } from "@/Npcs/registry";
import { npcTypeIds } from "@/Npcs/NpcTypeId";
import { countIngredientInSlots } from "@/Crafting/crafting-ingredients";
import { skillTreeIds } from "@/SkillTrees/SkillTreeId";
import { createInventoryItem } from "@/Inventory/createInventoryItem";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import {
  EMPTY_QUEST_LOG,
  createQuestLogSchema,
  creditQuestDungeonClear,
  creditQuestKill,
  describeQuestObjective,
  getQuestDefinition,
  getQuestStatus,
  listQuests,
  listQuestsGivenBy,
  normalizeQuestLog,
  questGiverMarker,
  questIds,
  questObjectiveProgress,
  questObjectiveTarget,
  withQuestAbandoned,
  withQuestCompleted,
  withQuestStarted,
  type IQuestLog,
  type TCountQuestIngredient,
} from ".";

const carryNothing: TCountQuestIngredient = () => 0;
const carry = (items: Record<string, number>): TCountQuestIngredient => (ingredient) =>
  countIngredientInSlots(
    Object.entries(items).map(([item_type_id, quantity]) =>
      createInventoryItem(item_type_id as ItemTypeId, 0, quantity),
    ),
    ingredient,
  );

describe("the quest registry", () => {
  test("has every id once, under its own id, in order", () => {
    expect(listQuests().map((quest) => quest.quest_id)).toEqual([...questIds]);
  });

  test("gives every quest from a real NPC, asks for real mobs and items, and pays in real items", () => {
    for (const quest of listQuests()) {
      expect(npcTypeIds).toContain(quest.giver);
      expect(getNpcTypeDefinition(quest.giver).dialog.nodes[`${quest.quest_id}_offer`]).toBeDefined();
      expect(quest.display_name.length).toBeGreaterThan(0);
      expect(quest.summary.length).toBeGreaterThan(0);
      expect(questObjectiveTarget(quest.objective)).toBeGreaterThan(0);
      if (quest.objective.kind === "slay") {
        for (const mob of quest.objective.mob_type_ids) {
          expect(getMobTypeDefinition(mob).mob_type_id).toBe(mob);
        }
      }
      if (quest.objective.kind === "gather" && "item_type_id" in quest.objective.ingredient) {
        expect(getItemTypeDefinition(quest.objective.ingredient.item_type_id)).toBeDefined();
      }
      expect(quest.rewards.items.length).toBeGreaterThan(0);
      for (const reward of quest.rewards.items) {
        expect(getItemTypeDefinition(reward.item_type_id).item_type_id).toBe(reward.item_type_id);
        expect(reward.quantity).toBeGreaterThan(0);
      }
      for (const reward of quest.rewards.experience ?? []) {
        expect(skillTreeIds).toContain(reward.tree_id);
        expect(reward.amount).toBeGreaterThan(0);
      }
      for (const required of quest.requires ?? []) {
        // Requires an earlier quest, so every chain starts somewhere
        expect(questIds.indexOf(required)).toBeLessThan(questIds.indexOf(quest.quest_id));
        expect(getQuestDefinition(required).repeatable).toBe(false);
      }
    }
  });

  test("words each objective", () => {
    expect(describeQuestObjective(getQuestDefinition("slime_cull").objective)).toBe("Slay 6 slimes");
    expect(describeQuestObjective(getQuestDefinition("bear_hunt").objective)).toBe("Slay a bear");
    expect(describeQuestObjective(getQuestDefinition("harvest_help").objective)).toBe("Bring 12 Wheat");
    expect(describeQuestObjective(getQuestDefinition("fish_supper").objective)).toBe("Bring 5 any common fish");
    expect(describeQuestObjective(getQuestDefinition("rift_breaker").objective)).toBe("Clear a dungeon beyond a rift");
    expect(describeQuestObjective(getQuestDefinition("strongholds").objective)).toBe(
      "Clear 3 dungeons beyond the rifts",
    );
  });
});

describe("a quest's status", () => {
  test("goes available → active → ready → completed for a slaying quest", () => {
    let log: IQuestLog = EMPTY_QUEST_LOG;
    expect(getQuestStatus(log, "slime_cull", carryNothing)).toBe("available");
    log = withQuestStarted(log, "slime_cull");
    expect(getQuestStatus(log, "slime_cull", carryNothing)).toBe("active");
    for (let i = 0; i < 6; i++) {
      const credit = creditQuestKill(log, "slime");
      expect(credit.progressed).toEqual(["slime_cull"]);
      log = credit.log;
    }
    expect(getQuestStatus(log, "slime_cull", carryNothing)).toBe("ready");
    // Never counted past its target
    expect(creditQuestKill(log, "slime").progressed).toEqual([]);
    log = withQuestCompleted(log, "slime_cull");
    expect(getQuestStatus(log, "slime_cull", carryNothing)).toBe("completed");
    expect(log.active).toEqual([]);
  });

  test("counts only the mobs a quest asks for", () => {
    const log = withQuestStarted(withQuestStarted(EMPTY_QUEST_LOG, "night_watch"), "slime_cull");
    const credit = creditQuestKill(log, "skeleton");
    expect(credit.progressed).toEqual(["night_watch"]);
    expect(credit.log.active.find((entry) => entry.quest_id === "slime_cull")!.progress).toBe(0);
    expect(creditQuestKill(log, "goblin").log).toBe(log);
  });

  test("is ready for a gathering quest while the items are carried", () => {
    const log = withQuestStarted(EMPTY_QUEST_LOG, "harvest_help");
    expect(getQuestStatus(log, "harvest_help", carry({ wheat: 11 }))).toBe("active");
    expect(getQuestStatus(log, "harvest_help", carry({ wheat: 12 }))).toBe("ready");
    const quest = getQuestDefinition("fish_supper");
    expect(questObjectiveProgress(quest, 0, carry({ trout: 2, perch: 2 }))).toBe(4);
    expect(questObjectiveProgress(quest, 0, carry({ trout: 9 }))).toBe(5);
  });

  test("counts dungeons cleared", () => {
    let log = withQuestStarted(EMPTY_QUEST_LOG, "rift_breaker");
    log = creditQuestDungeonClear(log).log;
    expect(getQuestStatus(log, "rift_breaker", carryNothing)).toBe("ready");
  });

  test("keeps a quest locked until the quests it requires are handed in", () => {
    expect(getQuestStatus(EMPTY_QUEST_LOG, "goblin_raiders", carryNothing)).toBe("locked");
    const done = withQuestCompleted(withQuestStarted(EMPTY_QUEST_LOG, "slime_cull"), "slime_cull");
    expect(getQuestStatus(done, "goblin_raiders", carryNothing)).toBe("available");
  });

  test("offers a repeatable quest again once handed in", () => {
    const log = withQuestCompleted(withQuestStarted(EMPTY_QUEST_LOG, "fish_supper"), "fish_supper");
    expect(getQuestStatus(log, "fish_supper", carryNothing)).toBe("available");
  });

  test("goes back on offer when given up", () => {
    const log = withQuestAbandoned(withQuestStarted(EMPTY_QUEST_LOG, "slime_cull"), "slime_cull");
    expect(getQuestStatus(log, "slime_cull", carryNothing)).toBe("available");
  });

  test("marks the giver: something to hand in first, then something on offer", () => {
    expect(questGiverMarker(EMPTY_QUEST_LOG, "village_hunter", carryNothing)).toBe("available");
    const taken = withQuestStarted(EMPTY_QUEST_LOG, "slime_cull");
    expect(questGiverMarker(taken, "village_hunter", carryNothing)).toBeNull();
    const ready = withQuestStarted(EMPTY_QUEST_LOG, "harvest_help");
    expect(questGiverMarker(ready, "village_farmer", carry({ wheat: 12 }))).toBe("ready");
    expect(questGiverMarker(EMPTY_QUEST_LOG, "pip", carryNothing)).toBeNull();
    expect(listQuestsGivenBy("pip")).toEqual([]);
  });
});

describe("a saved quest log", () => {
  const schema = createQuestLogSchema(z);

  test("round-trips", () => {
    const log = withQuestCompleted(withQuestStarted(EMPTY_QUEST_LOG, "slime_cull"), "slime_cull");
    const saved = withQuestStarted(log, "night_watch");
    expect(schema.parse(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  });

  test("drops quests the registry no longer knows, repeats, and bad progress", () => {
    expect(
      normalizeQuestLog({
        active: [
          { quest_id: "retired_quest", progress: 2 },
          { quest_id: "night_watch", progress: 3.7 },
          { quest_id: "night_watch", progress: 1 },
          { quest_id: "slime_cull", progress: -4 },
        ],
        completed: ["fish_supper", "nonsense", "slime_cull", "fish_supper"],
      }),
    ).toEqual({
      active: [
        { quest_id: "night_watch", progress: 3 },
        { quest_id: "slime_cull", progress: 0 },
      ],
      completed: ["slime_cull", "fish_supper"],
    });
    expect(schema.safeParse({ active: [{ quest_id: "gone", progress: 1 }], completed: [] }).success).toBe(true);
  });
});
