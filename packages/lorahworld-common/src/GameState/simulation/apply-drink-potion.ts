// apply-drink-potion.ts
//
// Drinking a potion — the `drink` half of the `consumeInventoryItem`
// input (see apply-consume-item.ts for eating): one flask leaves the
// stack, the potion's status effects are laid on the drinker (stretched
// by their alchemy), its healing starts as a quick regeneration (stacking
// with any food's) and its mana comes back at once (both scaled by their
// alchemy's potency). A draught that would do nothing — a healing potion
// at full health, a mana potion at full mana — is kept.

import type { IPotionDefinition } from "@/Potions/PotionDefinition";
import { resolveAlchemyModifiers } from "@/Potions/alchemy-modifiers";
import { isPotionDrinkPointless, resolvePotionDrink } from "@/Potions/potion-drink";
import { removeFromInventorySlot } from "@/Inventory/inventory-slots";
import { getPlayerSkillsForCombat } from "./combat-simulation-opts";
import type { IDroppedItemSimulationOpts } from "./dropped-items";
import { healthRegenForFood, stackHealthRegen } from "./health-regen";
import { grantPlayerStatusEffects } from "./status-effects/grant-status-effects";

/**
 * Drink one of the potion in `slot` (already known to hold it). Returns
 * whether it was drunk.
 */
export function drinkPotionFromSlot(
  opts: IDroppedItemSimulationOpts,
  uid: string,
  slot: number,
  potion: IPotionDefinition,
): boolean {
  const { state, config } = opts;
  const playerState = state.player_states[uid];
  const inventory = state.player_inventories[uid];
  if (!playerState || !inventory || playerState.health <= 0) {
    return false;
  }
  if (isPotionDrinkPointless(potion, playerState)) {
    return false;
  }
  const { slots, removed } = removeFromInventorySlot(inventory.slots, slot, 1);
  if (!removed) {
    return false;
  }
  inventory.slots = slots;
  opts.log({ kind: "inventoryUpdated", uid });

  const drink = resolvePotionDrink(
    potion,
    resolveAlchemyModifiers(getPlayerSkillsForCombat(state, uid)),
  );
  if (drink.effects.length > 0) {
    grantPlayerStatusEffects(opts, uid, drink.effects, {
      source: { kind: "player", uid },
      duration_multiplier: drink.duration_multiplier,
    });
  }
  if (drink.heal && drink.heal.amount > 0 && playerState.health < playerState.max_health) {
    playerState.health_regen = stackHealthRegen(
      playerState.health_regen,
      healthRegenForFood(
        {
          heal_amount: drink.heal.amount,
          heal_duration_seconds: drink.heal.duration_seconds,
        },
        config.tickrate,
      ),
    );
  }
  if (drink.mana > 0) {
    playerState.mana = Math.min(playerState.max_mana, playerState.mana + drink.mana);
  }
  return true;
}
