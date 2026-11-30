// quest-simulation-opts.ts
//
// What the quest steps work on: the state (mutated in place), and the logs
// their happenings go to — the quests' own, the inventory's (items taken
// and given, rewards dropped at the feet when the pockets are full) and the
// combat log's (`skillsUpdated`, for experience paid).

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { ILogger } from "@/ILogger";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import type { TCombatLogEntry } from "@/Combat/CombatLogEntry";
import type { TQuestLogEntry } from "./quest-log-entries";

export interface IQuestSimulationOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  logger: ILogger;
  logQuest: (entry: TQuestLogEntry) => void;
  logInventory: (entry: TInventoryLogEntry) => void;
  logCombat: (entry: TCombatLogEntry) => void;
}
