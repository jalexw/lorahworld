// dialog-conditions.ts
//
// Walking a dialog tree for one player: which node a conversation with an
// NPC begins at, and which of a node's replies they are offered — from
// what the conditions ask after (their tutorial step, what they carry,
// where their quests stand).
// Pure: the server builds the context from the game state, the tests by
// hand.

import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { TutorialStepId } from "@/Tutorial/steps/TutorialStep";
import type { QuestId } from "@/Quests/QuestId";
import type { TQuestStatus } from "@/Quests/quest-status";
import type {
  IDialogChoice,
  IDialogDefinition,
  IDialogNode,
  TDialogCondition,
} from "./DialogDefinition";

/** What a dialog's conditions may ask about the player talking. */
export interface IDialogContext {
  /** Their step in the tutorial; null outside it. */
  readonly tutorial_step_id: TutorialStepId | null;
  /** How many of an item they carry. */
  readonly countItem: (item_type_id: ItemTypeId) => number;
  /** Where a quest stands for them (`available` for anyone without a quest log). */
  readonly questStatus?: (quest_id: QuestId) => TQuestStatus;
}

export function isDialogConditionMet(
  condition: TDialogCondition | undefined,
  context: IDialogContext,
): boolean {
  if (!condition) {
    return true;
  }
  switch (condition.kind) {
    case "tutorial_step":
      return (
        context.tutorial_step_id !== null &&
        condition.step_ids.includes(context.tutorial_step_id)
      );
    case "lacks_item":
      return context.countItem(condition.item_type_id) <= 0;
    case "quest_status":
      return condition.statuses.includes(context.questStatus?.(condition.quest_id) ?? "available");
  }
}

/** The node a conversation begins at for this player (the first entry that holds). */
export function dialogEntryNodeId(dialog: IDialogDefinition, context: IDialogContext): string {
  for (const entry of dialog.entries) {
    if (isDialogConditionMet(entry.when, context)) {
      return entry.node;
    }
  }
  // Every dialog's last entry holds for everyone (Npcs.test.ts)
  return dialog.entries[dialog.entries.length - 1]!.node;
}

export function getDialogNode(dialog: IDialogDefinition, node_id: string): IDialogNode | null {
  return Object.prototype.hasOwnProperty.call(dialog.nodes, node_id)
    ? (dialog.nodes[node_id] ?? null)
    : null;
}

/** The indices (into the node's `choices`) of the replies this player is offered. */
export function availableDialogChoices(node: IDialogNode, context: IDialogContext): number[] {
  const offered: number[] = [];
  node.choices.forEach((choice: IDialogChoice, index: number): void => {
    if (isDialogConditionMet(choice.when, context)) {
      offered.push(index);
    }
  });
  return offered;
}
