import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { createPlayerAppearanceDefinitionSchema } from "@/player/player-appearance-definition";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { equipmentSlotIds } from "@/Equipment/EquipmentSlotId";
import { TUTORIAL_STEPS } from "@/Tutorial/steps/registry";
import { tutorialStepIds, type TutorialStepId } from "@/Tutorial/steps/TutorialStep";
import { listQuests } from "@/Quests/registry";
import { questStatuses, type TQuestStatus } from "@/Quests/quest-status";
import type { QuestId } from "@/Quests/QuestId";
import {
  MAX_DIALOG_CHOICES,
  MAX_OFFERED_DIALOG_CHOICES,
  NPC_TALK_REACH,
  NPC_TALK_VERTICAL_REACH,
  NPC_TYPES,
  availableDialogChoices,
  dialogEntryNodeId,
  fillDialogText,
  getDialogNode,
  getNpcBody,
  getNpcTypeDefinition,
  isWithinNpcTalkReach,
  listNpcTypes,
  npcTypeIds,
  type IDialogContext,
  type IDialogDefinition,
  type IDialogNode,
  type TDialogCondition,
} from ".";

const appearanceSchema = createPlayerAppearanceDefinitionSchema(z);

function contextOn(
  step: TutorialStepId | null,
  carried: Record<string, number> = {},
  quests: Partial<Record<QuestId, TQuestStatus>> = {},
): IDialogContext {
  return {
    tutorial_step_id: step,
    countItem: (item) => carried[item] ?? 0,
    questStatus: (quest_id) => quests[quest_id] ?? "available",
  };
}

/**
 * Every circumstance a node's replies can see: each tutorial step (or
 * none), each item asked after carried or not, each quest asked after at
 * each status.
 */
function contextsFor(node: IDialogNode): IDialogContext[] {
  const conditions: TDialogCondition[] = node.choices.flatMap((choice) => (choice.when ? [choice.when] : []));
  const items = [...new Set(conditions.flatMap((c) => (c.kind === "lacks_item" ? [c.item_type_id] : [])))];
  const quests = [...new Set(conditions.flatMap((c) => (c.kind === "quest_status" ? [c.quest_id] : [])))];
  const steps: (TutorialStepId | null)[] = conditions.some((c) => c.kind === "tutorial_step")
    ? [...tutorialStepIds, null]
    : [null];
  let carried: Record<string, number>[] = [{}];
  for (const item of items) {
    carried = carried.flatMap((held) => [held, { ...held, [item]: 1 }]);
  }
  let statuses: Partial<Record<QuestId, TQuestStatus>>[] = [{}];
  for (const quest of quests) {
    statuses = statuses.flatMap((known) => questStatuses.map((status) => ({ ...known, [quest]: status })));
  }
  return steps.flatMap((step) =>
    carried.flatMap((held) => statuses.map((known) => contextOn(step, held, known))),
  );
}

/** Every node reachable from an entry (following every reply). */
function reachableNodes(dialog: IDialogDefinition): Set<string> {
  const seen = new Set<string>();
  const queue: string[] = dialog.entries.map((entry) => entry.node);
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const choice of dialog.nodes[id]?.choices ?? []) {
      if (choice.next !== null) queue.push(choice.next);
    }
  }
  return seen;
}

describe("the NPC registry", () => {
  test("has every id once, each under its own id", () => {
    expect(listNpcTypes().map((npc) => npc.npc_type_id)).toEqual([...npcTypeIds]);
    for (const id of npcTypeIds) {
      expect(getNpcTypeDefinition(id).npc_type_id).toBe(id);
    }
  });

  test("names and dresses everyone as a player could be: a valid look, real wearables in their own slots", () => {
    for (const npc of Object.values(NPC_TYPES)) {
      expect(npc.display_name.length).toBeGreaterThan(0);
      expect(npc.title.length).toBeGreaterThan(0);
      expect(npc.description.length).toBeGreaterThan(0);
      expect(appearanceSchema.safeParse(npc.appearance).success).toBe(true);
      for (const slot of equipmentSlotIds) {
        const worn = npc.equipment[slot];
        if (worn) {
          expect(getItemTypeDefinition(worn.item_type_id).wearable?.slot).toBe(slot);
        }
      }
      if (npc.held_item_type_id) {
        expect(getItemTypeDefinition(npc.held_item_type_id).item_type_id).toBe(npc.held_item_type_id);
      }
      const body = getNpcBody(npc);
      expect(body.height).toBeGreaterThan(0.8);
      expect(body.radius).toBeGreaterThan(0.1);
    }
  });
});

describe("every dialog", () => {
  for (const npc of listNpcTypes()) {
    test(`${npc.npc_type_id}'s holds together: entries end open to all, every reply leads somewhere, nothing unreachable`, () => {
      const dialog = npc.dialog;
      expect(dialog.entries.length).toBeGreaterThan(0);
      expect(dialog.entries.at(-1)!.when).toBeUndefined();
      for (const entry of dialog.entries) {
        expect(getDialogNode(dialog, entry.node)).not.toBeNull();
      }
      for (const [node_id, node] of Object.entries(dialog.nodes)) {
        expect(node_id.length).toBeLessThanOrEqual(64);
        expect(node.lines.length).toBeGreaterThan(0);
        expect(node.choices.length).toBeGreaterThan(0);
        expect(node.choices.length).toBeLessThanOrEqual(MAX_DIALOG_CHOICES);
        // Someone is always offered a way on
        expect(node.choices.some((choice) => choice.when === undefined)).toBe(true);
        // ...and nobody is offered more than the panel numbers
        for (const context of contextsFor(node)) {
          expect(availableDialogChoices(node, context).length).toBeLessThanOrEqual(MAX_OFFERED_DIALOG_CHOICES);
        }
        for (const choice of node.choices) {
          expect(choice.text.length).toBeGreaterThan(0);
          if (choice.next !== null) {
            expect(getDialogNode(dialog, choice.next)).not.toBeNull();
          }
          for (const action of choice.actions ?? []) {
            if (action.kind === "give_items") {
              for (const item of action.items) {
                expect(getItemTypeDefinition(item.item_type_id).item_type_id).toBe(item.item_type_id);
                expect(item.quantity).toBeGreaterThan(0);
              }
            }
          }
        }
      }
      expect([...reachableNodes(dialog)].sort()).toEqual(Object.keys(dialog.nodes).sort());
    });

    test(`${npc.npc_type_id}'s finishes only their own talk steps`, () => {
      const own = new Set(
        TUTORIAL_STEPS.flatMap((step) =>
          step.goal.kind === "talk" && step.goal.npc_type_id === npc.npc_type_id ? [step.step_id] : [],
        ),
      );
      for (const node of Object.values(npc.dialog.nodes)) {
        for (const choice of node.choices) {
          for (const action of choice.actions ?? []) {
            if (action.kind === "finish_tutorial_step") {
              expect(own.has(action.step_id)).toBe(true);
            }
          }
        }
      }
    });
  }

  test("lets every talk step be finished by talking: from its step's entry, a path of offered replies runs the finishing action", () => {
    for (const step of TUTORIAL_STEPS) {
      const goal = step.goal;
      if (goal.kind !== "talk") continue;
      const dialog = getNpcTypeDefinition(goal.npc_type_id).dialog;
      const context = contextOn(step.step_id);
      const seen = new Set<string>();
      const queue: string[] = [dialogEntryNodeId(dialog, context)];
      let finishes = false;
      while (queue.length > 0 && !finishes) {
        const id = queue.pop()!;
        if (seen.has(id)) continue;
        seen.add(id);
        const node = getDialogNode(dialog, id)!;
        for (const index of availableDialogChoices(node, context)) {
          const choice = node.choices[index]!;
          if ((choice.actions ?? []).some((action) => action.kind === "finish_tutorial_step" && action.step_id === step.step_id)) {
            finishes = true;
          }
          if (choice.next !== null) queue.push(choice.next);
        }
      }
      expect(finishes).toBe(true);
    }
  });

  test("greets a player on each step from some node, and outside the tutorial too", () => {
    for (const npc of listNpcTypes()) {
      for (const step of [...tutorialStepIds, null]) {
        expect(getDialogNode(npc.dialog, dialogEntryNodeId(npc.dialog, contextOn(step)))).not.toBeNull();
      }
    }
  });
});

describe("quest givers", () => {
  /** The replies on a path from the greeting to one that runs `kind` for the quest, for a player at `status`. */
  function reachesAction(quest_id: QuestId, status: TQuestStatus, kind: "start_quest" | "complete_quest"): boolean {
    const dialog = getNpcTypeDefinition(listQuests().find((quest) => quest.quest_id === quest_id)!.giver).dialog;
    const context = contextOn(null, {}, { [quest_id]: status });
    const seen = new Set<string>();
    const queue: string[] = [dialogEntryNodeId(dialog, context)];
    while (queue.length > 0) {
      const id = queue.pop()!;
      if (seen.has(id)) continue;
      seen.add(id);
      const node = getDialogNode(dialog, id)!;
      for (const index of availableDialogChoices(node, context)) {
        const choice = node.choices[index]!;
        if ((choice.actions ?? []).some((action) => action.kind === kind && action.quest_id === quest_id)) {
          return true;
        }
        if (choice.next !== null) queue.push(choice.next);
      }
    }
    return false;
  }

  test("let every quest be taken on while it is on offer, and handed in once it is done — and not otherwise", () => {
    for (const quest of listQuests()) {
      expect(reachesAction(quest.quest_id, "available", "start_quest")).toBe(true);
      expect(reachesAction(quest.quest_id, "ready", "complete_quest")).toBe(true);
      for (const status of ["locked", "active", "completed"] as const) {
        expect(reachesAction(quest.quest_id, status, "start_quest")).toBe(false);
        expect(reachesAction(quest.quest_id, status, "complete_quest")).toBe(false);
      }
    }
  });

  test("only run quest actions for their own quests", () => {
    for (const npc of listNpcTypes()) {
      const own = new Set(listQuests().filter((quest) => quest.giver === npc.npc_type_id).map((quest) => quest.quest_id));
      for (const node of Object.values(npc.dialog.nodes)) {
        for (const choice of node.choices) {
          for (const action of choice.actions ?? []) {
            if (action.kind === "start_quest" || action.kind === "complete_quest" || action.kind === "abandon_quest") {
              expect(own.has(action.quest_id)).toBe(true);
            }
          }
        }
      }
    }
  });
});

describe("dialog conditions", () => {
  test("pick the first entry that holds", () => {
    const dialog = getNpcTypeDefinition("elder_maren").dialog;
    expect(dialogEntryNodeId(dialog, contextOn("wake"))).toBe("greet");
    expect(dialogEntryNodeId(dialog, contextOn("arm"))).toBe("go_to_brannoc");
    expect(dialogEntryNodeId(dialog, contextOn(null))).toBe("idle");
  });

  test("offer a reply asking after an item only to those who lack it", () => {
    const dialog = getNpcTypeDefinition("beekeeper_tobin").dialog;
    const greet = getDialogNode(dialog, "greet")!;
    const honey: number = greet.choices.findIndex((choice) => choice.when?.kind === "lacks_item");
    expect(availableDialogChoices(greet, contextOn(null))).toContain(honey);
    expect(availableDialogChoices(greet, contextOn(null, { honey: 1 }))).not.toContain(honey);
  });
});

describe("talking", () => {
  test("is heard within the reach, up close and not across a cliff", () => {
    expect(isWithinNpcTalkReach([0, 0, 0], [NPC_TALK_REACH - 0.01, 0, 0])).toBe(true);
    expect(isWithinNpcTalkReach([0, 0, 0], [NPC_TALK_REACH, 0, 0.5])).toBe(false);
    expect(isWithinNpcTalkReach([0, 0, 0], [1, NPC_TALK_VERTICAL_REACH + 0.5, 0])).toBe(false);
  });

  test("puts the player's name in a line", () => {
    expect(fillDialogText("Welcome, {name}. Rest, {name}.", "Lorah")).toBe("Welcome, Lorah. Rest, Lorah.");
    expect(fillDialogText("Welcome, {name}.", "  ")).toBe("Welcome, traveller.");
    expect(fillDialogText("Welcome, {name}.", null)).toBe("Welcome, traveller.");
  });
});
