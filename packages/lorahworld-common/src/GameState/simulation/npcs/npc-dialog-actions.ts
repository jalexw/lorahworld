// npc-dialog-actions.ts
//
// Doing what a picked reply does (see `@/Npcs`' `TDialogAction`): finishing
// the player's tutorial step (through `finishTutorialStepThrough`, which
// hands out the step's grants and says its line), handing them items
// (topped up), and taking quests on, handing them in and giving them up
// (see ../quests/).

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import type { TDialogAction } from "@/Npcs/dialog/DialogDefinition";
import type { TTutorialLogEntry } from "../tutorial/tutorial-log";
import { finishTutorialStepThrough } from "../tutorial/tutorial-finish-through";
import { topUpPlayerItems } from "../top-up-items";
import type { IQuestSimulationOpts } from "../quests/quest-simulation-opts";
import { abandonPlayerQuest, completePlayerQuest, startPlayerQuest } from "../quests/quest-actions";

export interface INpcDialogActionOpts extends IQuestSimulationOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  logTutorial: (entry: TTutorialLogEntry) => void;
  logInventory: (entry: TInventoryLogEntry) => void;
}

export function runDialogActions(
  opts: INpcDialogActionOpts,
  uid: string,
  actions: readonly TDialogAction[],
): void {
  for (const action of actions) {
    switch (action.kind) {
      case "finish_tutorial_step":
        finishTutorialStepThrough(
          { state: opts.state, log: opts.logTutorial, logInventory: opts.logInventory },
          uid,
          action.step_id,
        );
        break;
      case "give_items":
        if (topUpPlayerItems(opts.state, uid, action.items)) {
          opts.logInventory({ kind: "inventoryUpdated", uid });
        }
        break;
      case "start_quest":
        startPlayerQuest(opts, uid, action.quest_id);
        break;
      case "complete_quest":
        completePlayerQuest(opts, uid, action.quest_id);
        break;
      case "abandon_quest":
        abandonPlayerQuest(opts, uid, action.quest_id);
        break;
    }
  }
}
