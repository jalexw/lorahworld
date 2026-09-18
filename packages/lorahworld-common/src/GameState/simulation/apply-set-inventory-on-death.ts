// apply-set-inventory-on-death.ts
//
// An admin's `setInventoryOnDeath` (the chat's `/ondeath`), applied to a
// world's live game state in game-loop order like the other admin world
// commands. The rule is one field the death-drop step reads on every kill
// (see apply-death-drops.ts); switching it changes what the *next* death
// drops and touches nothing already on the ground or in anyone's pockets.

import type { ILorahworldServerGameState } from "../game-state-schema";
import type { InventoryOnDeathSetting } from "@/WorldDefinition";

export interface IApplyInventoryOnDeathSettingOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  inventory_on_death: InventoryOnDeathSetting;
}

export interface IApplyInventoryOnDeathSettingResult {
  /** The rule the world had before the command. */
  previous: InventoryOnDeathSetting;
  /** The rule the world has now. */
  inventory_on_death: InventoryOnDeathSetting;
}

/** Switch the world's inventory-on-death rule. Applying the current rule is harmless. */
export function applyInventoryOnDeathSetting(
  opts: IApplyInventoryOnDeathSettingOpts,
): IApplyInventoryOnDeathSettingResult {
  const { state, inventory_on_death } = opts;
  const previous: InventoryOnDeathSetting = state.inventory_on_death;
  state.inventory_on_death = inventory_on_death;
  return { previous, inventory_on_death };
}

export default applyInventoryOnDeathSetting;
