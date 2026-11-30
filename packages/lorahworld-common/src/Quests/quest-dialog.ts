// quest-dialog.ts
//
// A quest giver's dialog, built from the quests they give: a greeting
// whose replies are, for each of their quests, the one fitting its status
// — ask about it while it is on offer, ask after it while it is under way,
// hand it in once it is done — then the giver's own small talk and a
// farewell. Each quest adds its own nodes (offered, accepted, asked after,
// given up, handed in), worded from its definition's `dialog`. Being data,
// the result is checked like any hand-written dialog (`Npcs.test.ts`).
// Only one of a quest's three replies is ever offered at once, so a giver
// offers at most one reply per quest, plus their small talk and goodbye.

import type {
  IDialogChoice,
  IDialogDefinition,
  IDialogNode,
} from "@/Npcs/dialog/DialogDefinition";
import type { QuestId } from "./QuestId";
import { getQuestDefinition } from "./registry";

/** Something else to talk about: a reply from the greeting and the giver's answer. */
export interface IQuestGiverTopic {
  /** Its node's id (not ending in a quest node's suffix). */
  readonly node_id: string;
  /** The player's question. */
  readonly ask: string;
  /** The giver's answer, a paragraph each. */
  readonly lines: readonly string[];
}

export interface IQuestGiverDialogSpec {
  /** What they say on being spoken to. */
  readonly greeting: readonly string[];
  /** The quests they give, in the order their replies are listed. */
  readonly quests: readonly QuestId[];
  /** Small talk, after the quests' replies. */
  readonly topics?: readonly IQuestGiverTopic[];
  /** The goodbye reply. */
  readonly farewell?: string;
}

/** The greeting's node id. */
export const QUEST_GIVER_GREETING_NODE = "greet" as const;

/** The node ids a quest adds to its giver's dialog. */
export function questDialogNodeIds(quest_id: QuestId) {
  return {
    offer: `${quest_id}_offer`,
    accepted: `${quest_id}_accepted`,
    progress: `${quest_id}_progress`,
    abandoned: `${quest_id}_abandoned`,
    done: `${quest_id}_done`,
  } as const;
}

const BACK_TO_GREETING = "Is there anything else?" as const;

function questGreetingChoices(quest_id: QuestId): IDialogChoice[] {
  const quest = getQuestDefinition(quest_id);
  const ids = questDialogNodeIds(quest_id);
  return [
    {
      text: quest.dialog.turn_in,
      next: ids.done,
      when: { kind: "quest_status", quest_id, statuses: ["ready"] },
      actions: [{ kind: "complete_quest", quest_id }],
    },
    {
      text: `About "${quest.display_name}"...`,
      next: ids.progress,
      when: { kind: "quest_status", quest_id, statuses: ["active"] },
    },
    {
      text: quest.dialog.ask,
      next: ids.offer,
      when: { kind: "quest_status", quest_id, statuses: ["available"] },
    },
  ];
}

function questNodes(quest_id: QuestId): Record<string, IDialogNode> {
  const quest = getQuestDefinition(quest_id);
  const ids = questDialogNodeIds(quest_id);
  return {
    [ids.offer]: {
      lines: quest.dialog.offer,
      choices: [
        {
          text: "I'll do it.",
          next: ids.accepted,
          when: { kind: "quest_status", quest_id, statuses: ["available"] },
          actions: [{ kind: "start_quest", quest_id }],
        },
        { text: "Not just now.", next: QUEST_GIVER_GREETING_NODE },
      ],
    },
    [ids.accepted]: {
      lines: quest.dialog.accepted,
      choices: [
        { text: "I'll be off, then.", next: null },
        { text: BACK_TO_GREETING, next: QUEST_GIVER_GREETING_NODE },
      ],
    },
    [ids.progress]: {
      lines: quest.dialog.progress,
      choices: [
        { text: "I'm on it.", next: null },
        {
          text: "I'd rather give it up.",
          next: ids.abandoned,
          when: { kind: "quest_status", quest_id, statuses: ["active", "ready"] },
          actions: [{ kind: "abandon_quest", quest_id }],
        },
        { text: BACK_TO_GREETING, next: QUEST_GIVER_GREETING_NODE },
      ],
    },
    [ids.abandoned]: {
      lines: ["Ah, well. The offer stands, should you change your mind."],
      choices: [
        { text: "Farewell.", next: null },
        { text: BACK_TO_GREETING, next: QUEST_GIVER_GREETING_NODE },
      ],
    },
    [ids.done]: {
      lines: quest.dialog.complete,
      choices: [
        { text: "Glad to help.", next: null },
        { text: BACK_TO_GREETING, next: QUEST_GIVER_GREETING_NODE },
      ],
    },
  };
}

/** The whole dialog of a giver of these quests. */
export function buildQuestGiverDialog(spec: IQuestGiverDialogSpec): IDialogDefinition {
  const topics = spec.topics ?? [];
  const nodes: Record<string, IDialogNode> = {
    [QUEST_GIVER_GREETING_NODE]: {
      lines: spec.greeting,
      choices: [
        ...spec.quests.flatMap(questGreetingChoices),
        ...topics.map((topic): IDialogChoice => ({ text: topic.ask, next: topic.node_id })),
        { text: spec.farewell ?? "Farewell.", next: null },
      ],
    },
  };
  for (const quest_id of spec.quests) {
    Object.assign(nodes, questNodes(quest_id));
  }
  for (const topic of topics) {
    nodes[topic.node_id] = {
      lines: topic.lines,
      choices: [
        { text: BACK_TO_GREETING, next: QUEST_GIVER_GREETING_NODE },
        { text: spec.farewell ?? "Farewell.", next: null },
      ],
    };
  }
  return { entries: [{ node: QUEST_GIVER_GREETING_NODE }], nodes };
}
