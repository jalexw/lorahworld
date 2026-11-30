// Quests — the jobs the villagers give: the quest registry (who gives each,
// what it asks — slaying, gathering, clearing dungeons —, what it pays, and
// what the giver says about it), a character's quest log and where each
// quest stands for them, the pure changes a log goes through, and the
// giver dialogs built from the quests. The server keeps the logs and
// counts the objectives (`GameState/simulation/quests/`); the client shows
// them (the quest tracker, the givers' markers, the wiki).

export { questIds, isQuestId } from "./QuestId";
export type { QuestId } from "./QuestId";
export type {
  IQuestDefinition,
  TQuestObjective,
  TQuestObjectiveKind,
  IQuestItemReward,
  IQuestExperienceReward,
  IQuestRewards,
  IQuestDialogText,
} from "./QuestDefinition";
export { QUESTS, getQuestDefinition, listQuests, listQuestsGivenBy } from "./registry";
export {
  EMPTY_QUEST_LOG,
  normalizeQuestLog,
  createActiveQuestSchema,
  createQuestLogSchema,
  cloneQuestLog,
  isQuestLogEmpty,
} from "./QuestLog";
export type { IActiveQuest, IQuestLog } from "./QuestLog";
export {
  questObjectiveTarget,
  questObjectiveProgress,
  isQuestObjectiveMet,
  describeQuestObjective,
} from "./quest-objectives";
export type { TCountQuestIngredient } from "./quest-objectives";
export { questStatuses, getQuestStatus, questGiverMarker } from "./quest-status";
export type { TQuestStatus, TQuestGiverMarker } from "./quest-status";
export {
  withQuestStarted,
  withQuestAbandoned,
  withQuestCompleted,
  creditQuestKill,
  creditQuestDungeonClear,
} from "./quest-log-changes";
export type { IQuestCredit } from "./quest-log-changes";
export {
  buildQuestGiverDialog,
  questDialogNodeIds,
  QUEST_GIVER_GREETING_NODE,
} from "./quest-dialog";
export type { IQuestGiverDialogSpec, IQuestGiverTopic } from "./quest-dialog";
