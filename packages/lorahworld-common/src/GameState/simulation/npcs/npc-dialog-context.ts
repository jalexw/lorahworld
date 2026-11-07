// npc-dialog-context.ts
//
// What an NPC's dialog conditions ask about a player (see
// `@/Npcs/dialog/dialog-conditions.ts`), read from the game state: their
// step in the tutorial, what they carry.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { IDialogContext } from "@/Npcs/dialog/dialog-conditions";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import { countItemsOfType } from "@/Inventory/inventory-slots";

export function dialogContextFor(
  state: Pick<ILorahworldServerGameState, "tutorial" | "player_inventories">,
  uid: string,
): IDialogContext {
  return {
    tutorial_step_id: state.tutorial?.progress[uid]?.step_id ?? null,
    countItem: (item_type_id: ItemTypeId): number => {
      const slots = state.player_inventories[uid]?.slots;
      return slots ? countItemsOfType(slots, item_type_id) : 0;
    },
  };
}
