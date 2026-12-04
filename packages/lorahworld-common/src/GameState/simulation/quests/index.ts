// Quests (see @/Quests), server-side: each player's quest log in the game
// state, taking quests on, handing them in and giving them up (a quest
// giver's replies), and counting the kills and dungeon clears they ask for.

export type { TQuestLogEntry, TQuestLogUpdatedEntry, TQuestMessageEntry } from "./quest-log-entries";
export type { IQuestSimulationOpts } from "./quest-simulation-opts";
export { playerQuestLog, setPlayerQuestLog, playerQuestIngredientCounter } from "./player-quests";
export {
  startPlayerQuest,
  completePlayerQuest,
  abandonPlayerQuest,
  describeQuestRewards,
} from "./quest-actions";
export {
  creditPlayerQuestKill,
  creditPartyQuestKill,
  creditPlayersQuestDungeonClear,
} from "./quest-credit";
